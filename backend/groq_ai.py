import os
import logging
from typing import List, Optional
from groq import Groq
from dotenv import load_dotenv

load_dotenv()
logger = logging.getLogger(__name__)

_client: Optional[Groq] = None

FAST_MODEL = "llama-3.1-8b-instant"
SMART_MODEL = "llama-3.3-70b-versatile"

SYSTEM_PROMPT = """You are LogiSense AI — an expert logistics and supply chain optimization assistant embedded in a real-time monitoring dashboard.

Your role:
- Analyze shipment risk in real time across India's logistics network
- Identify disruption causes: weather, congestion, mechanical failure, port delays
- Recommend proactive rerouting, priority escalation, and operational actions
- Communicate clearly, concisely, and with urgency when needed

Tone: professional, direct. No fluff. Numbers and timelines where relevant.
Format: use **bold** for key terms, bullet points for lists."""


def _get_client() -> Groq:
    global _client
    if _client is None:
        _client = Groq(api_key=os.getenv("GROQ_API_KEY", ""))
    return _client


def analyze_shipment_risk(shipment: dict) -> str:
    try:
        prompt = f"""Analyze this shipment urgently:

**{shipment.get('shipment_id', 'N/A')}** | {shipment.get('origin', '?')} → {shipment.get('destination', '?')}
- Risk Level: **{shipment.get('risk_level', 'UNKNOWN')}**
- Delay Probability: {shipment.get('delay_probability', 0) * 100:.1f}%
- Speed: {shipment.get('vehicle_speed', 0):.0f} km/h
- Cargo: {shipment.get('cargo_type', 'N/A')} ({shipment.get('weight', 0):.0f} kg)
- Status: {shipment.get('status', 'N/A')}

Provide:
1. **Risk Summary** (1 sentence)
2. **Primary Cause**
3. **Immediate Action**
4. **Alternate Route** (if applicable)
5. **ETA Impact** (hours)"""

        resp = _get_client().chat.completions.create(
            model=SMART_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt},
            ],
            temperature=0.25,
            max_tokens=450,
        )
        return resp.choices[0].message.content
    except Exception as e:
        logger.error(f"Groq analyze error: {e}")
        return f"AI analysis temporarily unavailable. Risk: **{shipment.get('risk_level', 'UNKNOWN')}**. Recommend manual review."


def chat_assistant(messages: List[dict], context: Optional[dict] = None) -> str:
    try:
        system = SYSTEM_PROMPT
        if context:
            system += f"""

**Live Dashboard Context:**
- Total Shipments: {context.get('total_shipments', 0)}
- At Risk (HIGH/CRITICAL): {context.get('at_risk', 0)}
- Active Unread Alerts: {context.get('active_alerts', 0)}
- Average Delay Probability: {context.get('avg_delay_probability', 0)}%
- On-Time Rate: {context.get('on_time_rate', 0)}%"""

        resp = _get_client().chat.completions.create(
            model=SMART_MODEL,
            messages=[{"role": "system", "content": system}] + messages,
            temperature=0.5,
            max_tokens=900,
        )
        return resp.choices[0].message.content
    except Exception as e:
        logger.error(f"Groq chat error: {e}")
        return "I'm experiencing a connection issue. Please retry in a moment."


def generate_alert_recommendation(alert_type: str, shipment: dict) -> str:
    try:
        prompt = (
            f"Generate a 2-sentence actionable recommendation for:\n"
            f"Alert: {alert_type} | Shipment: {shipment.get('shipment_id')} "
            f"({shipment.get('origin')} → {shipment.get('destination')}) | "
            f"Cargo: {shipment.get('cargo_type')} | Risk: {shipment.get('risk_level')}"
        )
        resp = _get_client().chat.completions.create(
            model=FAST_MODEL,
            messages=[
                {"role": "system", "content": "You are a logistics expert. Be brief and actionable."},
                {"role": "user", "content": prompt},
            ],
            temperature=0.3,
            max_tokens=120,
        )
        return resp.choices[0].message.content
    except Exception as e:
        logger.error(f"Groq alert rec error: {e}")
        return "Contact fleet manager and assess alternate routing options immediately."
