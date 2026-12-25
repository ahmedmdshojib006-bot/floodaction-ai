import os
import re
import html
import json
import logging
import httpx
from dotenv import load_dotenv
from telegram import Update
from telegram.error import BadRequest, Conflict, NetworkError, TimedOut
from telegram.ext import (
    ApplicationBuilder,
    CommandHandler,
    MessageHandler,
    ContextTypes,
    filters
)

# Load environment variables from backend/.env
env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".env")
load_dotenv(dotenv_path=env_path)

logger = logging.getLogger("FloodAction.TelegramBot")

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "9000868174:AAFZKZqn4KVtEtPvCylLIdXJIrGySMScz2o")
_runtime_port = os.getenv("PORT", "8000")
_raw_backend = os.getenv("BACKEND_URL", f"http://127.0.0.1:{_runtime_port}")
BACKEND_URL = _raw_backend.replace("://localhost", "://127.0.0.1")
# When running on dynamic cloud ports (e.g. Render), avoid targeting hardcoded port 8000 if PORT differs
if _runtime_port != "8000" and BACKEND_URL == "http://127.0.0.1:8000":
    BACKEND_URL = f"http://127.0.0.1:{_runtime_port}"

NEED_TRANSLATIONS = {
    "bridge_collapse": "ব্রিজ/রাস্তা ক্ষতিগ্রস্ত (Bridge Collapse 🚨)",
    "rescue_boat": "উদ্ধারকারী বোট (Rescue Boat)",
    "drinking_water": "খাওয়ার পানি (Drinking Water)",
    "food": "শুকনা খাবার (Food Relief)",
    "medical": "চিকিৎসা সহায়তা / ঔষধ (Medical Doctor)",
    "shelter": "নিরাপদ আশ্রয় (Flood Shelter)"
}


async def safe_edit_or_reply(ack_msg, message, text: str, use_html: bool = True):
    """Safely edits acknowledgment message with HTML fallback to plain text so special chars never break replies."""
    try:
        if use_html:
            await ack_msg.edit_text(text, parse_mode="HTML")
        else:
            await ack_msg.edit_text(text)
    except BadRequest as err:
        logger.warning(f"Telegram BadRequest on edit_text ({err}); retrying plain text...")
        plain = re.sub(r"</?(?:b|i|code)>", "", text)
        try:
            await ack_msg.edit_text(plain)
        except Exception:
            await message.reply_text(plain)
    except Exception as err:
        logger.error(f"Unexpected error editing Telegram message: {err}")


async def start_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Greets the citizen and explains how to send emergency flood rescue requests."""
    if not update.message:
        return
    user = update.effective_user
    greeting_name = html.escape(user.first_name if user and user.first_name else "Citizen")

    msg = (
        f"🚨 <b>FloodAction AI Emergency Rescue Bot</b> 🚨\n"
        f"স্বাগতম, {greeting_name}!\n\n"
        f"বন্যা কবলিত এলাকায় যে কোনো জরুরি উদ্ধার বা সহায়তার জন্য আপনার বার্তা এখানে বাংলায়, বাংলিশে বা ইংরেজিতে লিখুন।\n\n"
        f"📌 <b>আপনি সরাসরি যা লিখতে পারেন:</b>\n"
        f"• আপনার এলাকা বা ইউনিয়ন (e.g. পরশুরাম, ফুলগাজী, ছাগলনাইয়া, লাকসাম, মহিপাল)\n"
        f"• কতজন মানুষ বা পরিবার আটকে আছেন\n"
        f"• কি সহায়তা প্রয়োজন (বোট, খাবার, খাওয়ার পানি, ওষুধ, ডাক্তার)\n"
        f"• 📍 সবচেয়ে নিখুঁত লোকেশনের জন্য টেলিগ্রামের 📎 আইকন থেকে <b>Location</b> শেয়ার করতে পারেন\n\n"
        f"💡 উদাহরণ দেখতে /help কমান্ড চাপুন।"
    )
    await update.message.reply_text(msg, parse_mode="HTML")


async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Provides example SOS messages for quick reference."""
    if not update.message:
        return
    help_text = (
        f"🆘 <b>জরুরি বার্তা পাঠানোর উদাহরণ (Example SOS Texts)</b>\n\n"
        f"১. <b>বাংলায়:</b>\n"
        f"\"ফেনী পরশুরাম ৩ তলায় ১০ জন আটকা, খাবার ও বোট লাগবে দ্রুত।\"\n\n"
        f"২. <b>বাংলিশে (Banglish):</b>\n"
        f"\"Feni sadore 3 tolai 10 jon pani te atka, bacha ache, rescue boat dorkar\"\n\n"
        f"৩. <b>ইংরেজিতে (English):</b>\n"
        f"\"Sylhet Gowainghat Jaflong road submerged, 8 people trapped on rooftop, infant fever emergency doctor needed.\"\n\n"
        f"⚡ কোনো ফর্ম পূরণ করতে হবে না, শুধু স্বাভাবিক ভাষায় মেসেজ লিখে পাঠিয়ে দিন!"
    )
    await update.message.reply_text(help_text, parse_mode="HTML")


async def handle_incoming_sos(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Processes natural language flood rescue messages and records them in the dispatch system."""
    message = update.message
    if not message or not message.text:
        return

    raw_text = message.text.strip()
    user = update.effective_user
    username = (user.username or user.first_name or f"User_{user.id}") if user else "Citizen"
    chat_id = str(message.chat_id)

    logger.info(f"Telegram SOS received from @{username} (Chat ID {chat_id}): '{raw_text}'")

    # 1. Send instant acknowledgment
    ack_msg = await message.reply_text("🔄 আপনার মেসেজটি AI দ্বারা প্রসেস করা হচ্ছে...")

    data = None
    try:
        # 2. Forward to FastAPI /api/sos/parse endpoint (fast fail timeout -> fallback immediately if offline)
        endpoint = f"{BACKEND_URL}/api/sos/parse"
        payload = {
            "message": raw_text,
            "source": "TELEGRAM",
            "sender_info": f"@{username} (Telegram ID: {chat_id})"
        }

        async with httpx.AsyncClient(timeout=8.0) as client:
            response = await client.post(endpoint, json=payload)

        if response.status_code == 200:
            data = response.json()
        else:
            logger.warning(f"Backend returned {response.status_code}; switching to direct local fallback.")
    except Exception as e:
        logger.warning(f"Backend HTTP call failed ({e}); running direct local AI parser fallback.")

    # 3. Direct fallback parse & DB persistence if HTTP server wasn't reachable
    if data is None:
        try:
            from backend.services.ai_parser import parse_sos_message
            from backend.models.database import AsyncSessionLocal, init_db
            from backend.models.sos_report import SOSReport
            from backend.services.connection_manager import manager

            await init_db()
            parsed = await parse_sos_message(raw_text)
            async with AsyncSessionLocal() as session:
                rep = SOSReport(
                    raw_message=raw_text,
                    source="TELEGRAM",
                    sender_info=f"@{username} (ID: {chat_id})",
                    location=parsed.get("location", "Feni Flood Sector"),
                    district=parsed.get("district", "Feni"),
                    people_count=parsed.get("people_count", 1),
                    critical_needs=json.dumps(parsed.get("critical_needs", ["rescue_boat"])),
                    severity_score=parsed.get("severity_score", 4),
                    priority_level=parsed.get("priority_level", "HIGH"),
                    lat=parsed.get("lat", 23.0159),
                    lng=parsed.get("lng", 91.3976),
                    status="PENDING"
                )
                session.add(rep)
                await session.commit()
                await session.refresh(rep)
                data = rep.to_dict()
                data["location_precision"] = parsed.get("location_precision", "sector_centroid")

            await manager.broadcast({
                "event": "NEW_SOS_REPORT",
                "data": data,
                "message": f"🚨 [TELEGRAM SOS] {data.get('location')}: {data.get('people_count')} people ({data.get('priority_level')})"
            })
        except Exception as fallback_err:
            logger.error(f"Fallback direct parse failed: {fallback_err}")
            await safe_edit_or_reply(
                ack_msg,
                message,
                "❌ দুঃখিত, সংযোগের ত্রুটির কারণে বার্তাটি তাৎক্ষণিকভাবে প্রসেস করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।",
                use_html=False
            )
            return

    # 4. Build safe HTML confirmation card (never fails on underscores/symbols)
    location = html.escape(str(data.get("location", "Feni / Sylhet Region")))
    people_count = data.get("people_count", 1)
    severity = data.get("severity_score", 4)
    priority = html.escape(str(data.get("priority_level", "HIGH")))
    precision = data.get("location_precision", "sector_centroid")
    raw_needs = data.get("critical_needs", [])
    if isinstance(raw_needs, str):
        try:
            raw_needs = json.loads(raw_needs)
        except Exception:
            raw_needs = []

    formatted_needs = ", ".join([NEED_TRANSLATIONS.get(n, str(n).replace("_", " ")) for n in raw_needs])
    if not formatted_needs:
        formatted_needs = "উদ্ধারকারী বোট ও পানি"

    gps_tip = ""
    if precision in ("sector_centroid", "default_hub"):
        gps_tip = (
            "\n\n📍 <i>সঠিক বাড়ির অবস্থান জানাতে অনুগ্রহ করে নিচের 📎 (Attachment) আইকন থেকে "
            "<b>Location</b> শেয়ার করুন — সাথে সাথে আপনার আগের রিকোয়েস্টেই এক্স্যাক্ট GPS যুক্ত হয়ে যাবে।</i>"
        )

    reply_card = (
        f"✅ <b>জরুরি উদ্ধার অনুরোধ নথিভুক্ত করা হয়েছে!</b>\n\n"
        f"📍 <b>এলাকা:</b> {location}\n"
        f"⚠️ <b>বিপদ মাত্রা:</b> Level {severity}/5 ({priority})\n"
        f"👥 <b>আটকে পড়া মানুষ:</b> ~{people_count} জন\n"
        f"🆘 <b>প্রয়োজনীয় সহায়তা:</b> {html.escape(formatted_needs)}\n\n"
        f"🚨 নিকটস্থ উদ্ধারকারী দল ও লাইভ ম্যাপে আপডেট পাঠানো হয়েছে।"
        f"{gps_tip}"
    )
    await safe_edit_or_reply(ack_msg, message, reply_card, use_html=True)


async def handle_incoming_location(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handles exact Telegram GPS Location pins (📎 -> Location) and attaches them to active SOS or logs new GPS SOS."""
    message = update.message
    if not message or not message.location:
        return

    lat = float(message.location.latitude)
    lng = float(message.location.longitude)
    user = update.effective_user
    username = (user.username or user.first_name or f"User_{user.id}") if user else "Citizen"
    chat_id = str(message.chat_id)
    sender_info = f"@{username} (Telegram ID: {chat_id})"

    logger.info(f"Telegram GPS Location received from @{username} (Chat ID {chat_id}): ({lat:.5f}, {lng:.5f})")
    ack_msg = await message.reply_text("📍 আপনার এক্স্যাক্ট GPS অবস্থান ম্যাপে যুক্ত করা হচ্ছে...")

    result = None
    try:
        endpoint = f"{BACKEND_URL}/api/sos/telegram-gps"
        async with httpx.AsyncClient(timeout=8.0) as client:
            response = await client.post(
                endpoint,
                json={"chat_id": chat_id, "sender_info": sender_info, "lat": lat, "lng": lng}
            )
        if response.status_code == 200:
            result = response.json()
    except Exception as err:
        logger.warning(f"Backend HTTP GPS endpoint failed ({err}); using direct DB handler fallback.")

    if result is None:
        try:
            from backend.models.database import AsyncSessionLocal, init_db
            from backend.routers.sos_router import attach_or_create_gps_sos

            await init_db()
            async with AsyncSessionLocal() as session:
                result = await attach_or_create_gps_sos(
                    db=session,
                    chat_id=chat_id,
                    sender_info=sender_info,
                    lat=lat,
                    lng=lng
                )
        except Exception as fallback_err:
            logger.error(f"GPS direct fallback failed: {fallback_err}")
            await safe_edit_or_reply(
                ack_msg,
                message,
                "❌ দুঃখিত, GPS অবস্থানটি সেভ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।",
                use_html=False
            )
            return

    rep = result.get("report", {})
    loc_label = html.escape(str(rep.get("location", f"{lat:.4f}, {lng:.4f} [GPS]")))
    rep_id = rep.get("id", "")
    action = result.get("action", "created")

    if action == "updated":
        reply_text = (
            f"📍 <b>সঠিক GPS লোকেশন আপডেট সম্পন্ন হয়েছে!</b>\n\n"
            f"🆔 <b>রিকোয়েস্ট আইডি:</b> #{rep_id}\n"
            f"📌 <b>এক্স্যাক্ট অবস্থান:</b> {loc_label}\n"
            f"🧭 <b>কোঅর্ডিনেট:</b> <code>{lat:.5f}, {lng:.5f}</code>\n\n"
            f"🚤 ম্যাপের পিন এখন আপনার প্রকৃত অবস্থানে সরানো হয়েছে।"
        )
    else:
        reply_text = (
            f"📍 <b>লাইভ GPS উদ্ধার অনুরোধ নথিভুক্ত হয়েছে!</b>\n\n"
            f"📌 <b>এক্স্যাক্ট অবস্থান:</b> {loc_label}\n"
            f"🧭 <b>কোঅর্ডিনেট:</b> <code>{lat:.5f}, {lng:.5f}</code>\n\n"
            f"💡 চাইলে এখন মেসেজ লিখে জানান কতজন আটকে আছেন ও কী কী সহায়তা লাগবে।"
        )
    await safe_edit_or_reply(ack_msg, message, reply_text, use_html=True)


async def telegram_error_handler(update: object, context: ContextTypes.DEFAULT_TYPE):
    """Logs Telegram API errors without crashing the bot polling loop."""
    err = context.error
    if isinstance(err, Conflict):
        logger.error("CONFLICT: Multiple Telegram bot instances are running! Close duplicate run_bot.py terminals.")
    elif isinstance(err, (NetworkError, TimedOut)):
        logger.warning(f"Transient Telegram network timeout: {err}")
    else:
        logger.error(f"Telegram bot error while handling update {update}: {err}", exc_info=err)


def build_telegram_application():
    """Builds and returns the python-telegram-bot application with concurrent update support."""
    app = (
        ApplicationBuilder()
        .token(BOT_TOKEN)
        .concurrent_updates(True)
        .build()
    )

    app.add_handler(CommandHandler("start", start_command))
    app.add_handler(CommandHandler("help", help_command))
    app.add_handler(MessageHandler(filters.LOCATION, handle_incoming_location))
    app.add_handler(MessageHandler(filters.TEXT & (~filters.COMMAND), handle_incoming_sos))
    app.add_error_handler(telegram_error_handler)

    return app
