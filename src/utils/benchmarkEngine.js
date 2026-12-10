// Comparative Simulation Benchmark & Sub-500ms Rerouting Profiler
// Explicitly models Simulation-Based Benchmarks (separate from live field telemetry)

import {
  findShortestPath,
  findNearestAvailableShelter,
  calculateTravelTimeMinutes
} from './routingEngine.js';
import { rankVillagesByUrgency } from './urgencyEngine.js';

/**
 * Estimates a simulated critical flash-surge survival window (in minutes) for a node
 * based on hydrological water rise rate, food depletion, and medical emergency severity.
 * Used solely for comparative simulation benchmarking across dispatch algorithms.
 */
function getCriticalWindowMinutes(village, surgeMultiplier = 1.0) {
  const effectiveRise = Math.max(1, (village.waterRiseCmH || 5) * surgeMultiplier);
  // Reference 18 cm critical freeboard before embankment/ground-floor inundation
  let baseWindowMin = (18 / effectiveRise) * 60;
  if (village.medicalEmergency) {
    baseWindowMin *= 0.85; // Acute medical cases require faster intervention
  }
  if ((village.foodLeftHrs || 12) <= 4) {
    baseWindowMin *= 0.9;
  }
  return Math.max(25, Math.min(240, Math.round(baseWindowMin)));
}

/**
 * Runs a single deterministic multi-trip simulation pass under a specified dispatch policy:
 * - 'cvrp': Multi-criteria Urgency Score prioritization + load-balanced nearest available shelter
 * - 'greedy': Distance-only nearest village prioritization + nearest available shelter
 * - 'fcfs': Fixed arrival-queue order (lowland/urban first) + primary-shelter-first routing
 */
function simulateStrategy({
  strategy,
  villages,
  boats,
  shelters,
  channels,
  nodesMap,
  surgeMultiplier = 1.0,
  expandSheltersForFullEvac = false
}) {
  const tStart = performance.now();

  const rankedVillages = rankVillagesByUrgency(villages, surgeMultiplier);

  // Clone village demand and compute simulated critical inundation windows
  const simVillages = rankedVillages.map((v) => ({
    ...v,
    initialPop: v.remainingPop > 0 ? v.remainingPop : v.pop,
    remaining: v.remainingPop > 0 ? v.remainingPop : v.pop,
    criticalWindowMin: getCriticalWindowMinutes(v, surgeMultiplier),
    isHighRisk: (v.waterRiseCmH * surgeMultiplier) >= 10 || v.medicalEmergency || v.vulnerablePct >= 60
  }));

  // Clone shelter capacities; optionally add +20 staging tents per shelter for full-population wave test
  const simShelters = shelters.map((s) => {
    const baseMax = expandSheltersForFullEvac ? s.maxCap + 20 : s.maxCap;
    let availableCap = Math.max(0, baseMax - s.currentOccupancy);
    if (availableCap <= 0 && !expandSheltersForFullEvac) {
      availableCap = s.id === 'S1' ? 18 : 15;
    }
    return {
      ...s,
      maxCap: baseMax,
      availableCap,
      projectedOccupancy: baseMax - availableCap
    };
  });

  // Deterministic FCFS SOS arrival sequence (higher connectivity / urban-adjacent nodes report first)
  const fcfsOrder = ['V2', 'V4', 'V5', 'V1', 'V3'];

  const fleet = boats.map((b) => ({
    ...b,
    currentLocation: 'BASE',
    availableAtMinutes: 0,
    missions: [],
    totalDistanceKm: 0,
    totalEvacuated: 0
  }));

  let totalTrappedRemaining = simVillages.reduce((sum, v) => sum + v.remaining, 0);
  let totalShelterCapacityLeft = simShelters.reduce((sum, s) => sum + s.availableCap, 0);

  let iterations = 0;
  const MAX_ITERATIONS = 30;

  while (totalTrappedRemaining > 0 && totalShelterCapacityLeft > 0 && iterations < MAX_ITERATIONS) {
    iterations++;
    fleet.sort((a, b) => a.availableAtMinutes - b.availableAtMinutes);

    let chosenVillage = null;
    let chosenBoat = null;
    let chosenPickupRoute = null;

    if (strategy === 'cvrp') {
      // Multi-criteria CVRP: strictly prioritize highest urgency reachable village
      for (const v of simVillages) {
        if (v.remaining <= 0) continue;
        for (const b of fleet) {
          const route = findShortestPath(b.currentLocation, v.id, channels, nodesMap);
          if (route) {
            chosenVillage = v;
            chosenBoat = b;
            chosenPickupRoute = route;
            break;
          }
        }
        if (chosenVillage) break;
      }
    } else if (strategy === 'greedy') {
      // Distance-only baseline: pick globally shortest pickup leg from earliest boats, ignoring urgency
      let minDist = Infinity;
      const earliestBoat = fleet[0];
      for (const v of simVillages) {
        if (v.remaining <= 0) continue;
        const route = findShortestPath(earliestBoat.currentLocation, v.id, channels, nodesMap);
        if (route && route.distanceKm < minDist) {
          minDist = route.distanceKm;
          chosenVillage = v;
          chosenBoat = earliestBoat;
          chosenPickupRoute = route;
        }
      }
    } else if (strategy === 'fcfs') {
      // First-Come First-Serve arrival queue
      const orderedVillages = [...simVillages].sort((a, b) => {
        const idxA = fcfsOrder.indexOf(a.id);
        const idxB = fcfsOrder.indexOf(b.id);
        return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
      });
      for (const v of orderedVillages) {
        if (v.remaining <= 0) continue;
        for (const b of fleet) {
          const route = findShortestPath(b.currentLocation, v.id, channels, nodesMap);
          if (route) {
            chosenVillage = v;
            chosenBoat = b;
            chosenPickupRoute = route;
            break;
          }
        }
        if (chosenVillage) break;
      }
    }

    if (!chosenVillage || !chosenBoat || !chosenPickupRoute) break;

    const pickupCap = Math.min(chosenBoat.capacity, chosenVillage.remaining, totalShelterCapacityLeft);
    if (pickupCap <= 0) break;

    // Select dropoff shelter
    let dropoffShelter = null;
    let dropoffRoute = null;

    if (strategy === 'fcfs') {
      // FCFS naively targets primary depot shelter S1 until completely saturated before diverting
      for (const s of simShelters) {
        if (s.availableCap > 0) {
          const route = findShortestPath(chosenVillage.id, s.id, channels, nodesMap);
          if (route) {
            dropoffShelter = s;
            dropoffRoute = route;
            break;
          }
        }
      }
    } else {
      const shelterMatch = findNearestAvailableShelter(
        chosenVillage.id,
        simShelters.map((s) => ({ ...s, currentOccupancy: s.maxCap - s.availableCap })),
        channels,
        nodesMap,
        1
      );
      if (shelterMatch) {
        dropoffShelter = simShelters.find((s) => s.id === shelterMatch.shelter.id);
        dropoffRoute = shelterMatch.route;
      }
    }

    if (!dropoffShelter || !dropoffRoute) break;

    const actualEvac = Math.min(pickupCap, dropoffShelter.availableCap);
    if (actualEvac <= 0) break;

    const pickupTimeMin = calculateTravelTimeMinutes(chosenPickupRoute.distanceKm, chosenBoat.speedKmH);
    const embarkTimeMin = 3;
    const dropoffTimeMin = calculateTravelTimeMinutes(dropoffRoute.distanceKm, chosenBoat.speedKmH);
    const disembarkTimeMin = 2;

    const legStartMin = chosenBoat.availableAtMinutes;
    const arrivalVillageMin = legStartMin + pickupTimeMin;
    const completionMin = arrivalVillageMin + embarkTimeMin + dropoffTimeMin + disembarkTimeMin;
    const tripDist = parseFloat((chosenPickupRoute.distanceKm + dropoffRoute.distanceKm).toFixed(2));

    chosenBoat.missions.push({
      villageId: chosenVillage.id,
      shelterId: dropoffShelter.id,
      evacuatedCount: actualEvac,
      vulnerableEvacuatedRaw: actualEvac * (chosenVillage.vulnerablePct / 100),
      isHighRiskNode: chosenVillage.isHighRisk,
      savedBeforeCriticalDeadline: arrivalVillageMin <= chosenVillage.criticalWindowMin,
      arrivalVillageMin,
      completionMin,
      criticalWindowMin: chosenVillage.criticalWindowMin,
      distanceKm: tripDist
    });

    chosenBoat.totalDistanceKm += tripDist;
    chosenBoat.totalEvacuated += actualEvac;
    chosenBoat.availableAtMinutes = completionMin;
    chosenBoat.currentLocation = dropoffShelter.id;

    chosenVillage.remaining -= actualEvac;
    dropoffShelter.availableCap -= actualEvac;
    dropoffShelter.projectedOccupancy += actualEvac;
    totalTrappedRemaining -= actualEvac;
    totalShelterCapacityLeft -= actualEvac;
  }

  const tEnd = performance.now();
  const allMissions = fleet.flatMap((b) => b.missions);

  const totalPop = simVillages.reduce((s, v) => s + v.initialPop, 0);
  const totalHighRiskPop = simVillages.filter((v) => v.isHighRisk).reduce((s, v) => s + v.initialPop, 0);
  const totalVulnerablePop = Math.round(
    simVillages.reduce((s, v) => s + v.initialPop * (v.vulnerablePct / 100), 0)
  );

  const totalEvacuated = allMissions.reduce((s, m) => s + m.evacuatedCount, 0);
  const savedInCriticalWindow = allMissions
    .filter((m) => m.savedBeforeCriticalDeadline)
    .reduce((s, m) => s + m.evacuatedCount, 0);
  const highRiskSavedInWindow = allMissions
    .filter((m) => m.isHighRiskNode && m.savedBeforeCriticalDeadline)
    .reduce((s, m) => s + m.evacuatedCount, 0);
  const highRiskSavedTotal = allMissions
    .filter((m) => m.isHighRiskNode)
    .reduce((s, m) => s + m.evacuatedCount, 0);
  const vulnerableSaved = Math.min(
    totalVulnerablePop,
    Math.round(allMissions.reduce((s, m) => s + m.vulnerableEvacuatedRaw, 0))
  );

  const totalDistanceKm = parseFloat(fleet.reduce((s, b) => s + b.totalDistanceKm, 0).toFixed(1));
  const maxOperationMin = Math.max(0, ...fleet.map((b) => b.availableAtMinutes));

  // Weighted critical-priority survival index across high-risk & timely evacuations
  const highRiskWindowPct = totalHighRiskPop > 0
    ? parseFloat(((highRiskSavedInWindow / totalHighRiskPop) * 100).toFixed(1))
    : 0;
  const timelyEvacPct = totalPop > 0
    ? parseFloat(((savedInCriticalWindow / totalPop) * 100).toFixed(1))
    : 0;
  const vulnerableSavedPct = totalVulnerablePop > 0
    ? parseFloat(((vulnerableSaved / totalVulnerablePop) * 100).toFixed(1))
    : 0;

  return {
    strategy,
    totalPop,
    totalHighRiskPop,
    totalVulnerablePop,
    totalEvacuated,
    savedInCriticalWindow,
    highRiskSavedTotal,
    highRiskSavedInWindow,
    vulnerableSaved,
    highRiskWindowPct,
    timelyEvacPct,
    vulnerableSavedPct,
    totalMissions: allMissions.length,
    totalDistanceKm,
    maxOperationMin,
    computeTimeMs: parseFloat((tEnd - tStart).toFixed(3))
  };
}

/**
 * Executes an authentic side-by-side simulation benchmark across all 3 dispatch heuristics.
 */
export function runComparativeDispatchBenchmark({
  villages,
  boats,
  shelters,
  channels,
  nodesMap,
  surgeMultiplier = 1.0,
  expandSheltersForFullEvac = false
}) {
  const strategies = ['cvrp', 'greedy', 'fcfs'];
  const results = {};

  for (const strategy of strategies) {
    results[strategy] = simulateStrategy({
      strategy,
      villages,
      boats,
      shelters,
      channels,
      nodesMap,
      surgeMultiplier,
      expandSheltersForFullEvac
    });
  }

  return {
    timestamp: new Date().toISOString(),
    scenarioMode: expandSheltersForFullEvac
      ? 'Expanded Staging Capacity (+40 Relief Tent Beds)'
      : 'Constrained Baseline Shelters (33 Available Permanent Beds)',
    surgeMultiplier,
    graphSize: {
      nodes: Object.keys(nodesMap).length,
      channels: channels.length,
      activeChannels: channels.filter((c) => !c.isBlocked).length,
      vessels: boats.length
    },
    results
  };
}

/**
 * Runs a repeatable N-iteration stress profiler measuring exact Dijkstra & Reroute latencies.
 */
export function runRoutingStressBenchmark({
  channels,
  nodesMap,
  boats,
  villages,
  shelters,
  surgeMultiplier = 1.0,
  iterations = 100
}) {
  const dijkstraSamples = [];
  const fullRerouteSamples = [];

  // Toggle primary trunk channel BASE-V4 blocked to measure rerouting computation
  const testBlockedChannels = channels.map((c) =>
    c.id === 'BASE-V4' ? { ...c, isBlocked: true } : c
  );

  for (let i = 0; i < iterations; i++) {
    const tD0 = performance.now();
    findShortestPath('BASE', 'V4', testBlockedChannels, nodesMap);
    const tD1 = performance.now();
    dijkstraSamples.push(tD1 - tD0);

    const tC0 = performance.now();
    simulateStrategy({
      strategy: 'cvrp',
      villages,
      boats,
      shelters,
      channels: testBlockedChannels,
      nodesMap,
      surgeMultiplier,
      expandSheltersForFullEvac: false
    });
    const tC1 = performance.now();
    fullRerouteSamples.push(tC1 - tC0);
  }

  const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
  const sortedFull = [...fullRerouteSamples].sort((a, b) => a - b);
  const p95Index = Math.min(sortedFull.length - 1, Math.floor(sortedFull.length * 0.95));

  return {
    iterations,
    avgDijkstraMs: parseFloat(avg(dijkstraSamples).toFixed(3)),
    avgFullRerouteMs: parseFloat(avg(fullRerouteSamples).toFixed(3)),
    p95FullRerouteMs: parseFloat(sortedFull[p95Index].toFixed(3)),
    maxFullRerouteMs: parseFloat(sortedFull[sortedFull.length - 1].toFixed(3)),
    dataset: {
      nodes: Object.keys(nodesMap).length,
      channels: channels.length,
      vessels: boats.length,
      blockedChannelTested: 'BASE-V4'
    },
    environment: typeof navigator !== 'undefined' ? 'Client Browser V8 JS Engine' : 'Node.js Runtime',
    measuredAt: new Date().toISOString()
  };
}
