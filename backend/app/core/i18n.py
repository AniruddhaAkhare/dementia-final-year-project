from typing import Dict, Any

TRANSLATIONS: Dict[str, Dict[str, str]] = {
    "en": {
        "welcome": "Welcome to Dementia AI Clinical Intelligence Platform",
        "login_success": "Login successful",
        "unauthorized": "Unauthorized access",
        "prediction_completed": "Dementia classification prediction completed",
        "risk_alert_title": "High Dementia Risk Alert Detected",
        "risk_alert_body": "Your assessment indicates an elevated risk level. We recommend scheduling a specialist consultation promptly.",
        "disclaimer": "This report is generated with AI assistance as a clinical decision-support aid and requires review by a qualified healthcare professional before being used for diagnosis or treatment decisions."
    },
    "hi": {
        "welcome": "डिमैंशिया एआई क्लिनिकल इंटेलिजेंस प्लेटफॉर्म में आपका स्वागत है",
        "login_success": "लॉगिन सफल रहा",
        "unauthorized": "अनाधिकृत पहुंच",
        "prediction_completed": "डिमैंशिया वर्गीकरण पूर्वानुमान पूर्ण हुआ",
        "risk_alert_title": "उच्च डिमैंशिया जोखिम चेतावनी पाई गई",
        "risk_alert_body": "आपके मूल्यांकन से उच्च जोखिम स्तर का संकेत मिलता है। हम जल्द से जल्द विशेषज्ञ परामर्श का सुझाव देते हैं।",
        "disclaimer": "यह रिपोर्ट नैदानिक निर्णय-सहायता सहायता के रूप में AI की मदद से बनाई गई है और निदान या उपचार के निर्णयों के लिए उपयोग किए जाने से पहले एक योग्य स्वास्थ्य सेवा पेशेवर द्वारा समीक्षा की आवश्यकता है।"
    },
    "mr": {
        "welcome": "डिमेंशिया एआय क्लिनिकल इंटेलिजन्स प्लॅटफॉर्मवर आपले स्वागत आहे",
        "login_success": "लॉगिन यशस्वी झाले",
        "unauthorized": "अनधिकृत प्रवेश",
        "prediction_completed": "डिमेंशिया वर्गीकरण अंदाज पूर्ण झाला",
        "risk_alert_title": "उच्च डिमेंशिया धोका इशारा आढळला",
        "risk_alert_body": "तुमच्या मूल्यांकनावरून जास्त धोक्याची पातळी दिसून येते. आम्ही लवकरात लवकर तज्ज्ञ डॉक्टरांचा सल्ला घेण्याची शिफारस करतो.",
        "disclaimer": "हा अहवाल क्लिनिकल निर्णय-सहा्यक म्हणून AI च्या मदतीने तयार केला गेला आहे आणि निदान किंवा उपचारांच्या निर्णयासाठी वापरण्यापूर्वी पात्र आरोग्य सेवा व्यावसायिकाने त्याचे पुनरावलोकन करणे आवश्यक आहे."
    }
}

def get_translation(key: str, lang: str = "en") -> str:
    lang = lang if lang in TRANSLATIONS else "en"
    return TRANSLATIONS.get(lang, {}).get(key, TRANSLATIONS["en"].get(key, key))

def get_bundle(lang: str = "en") -> Dict[str, str]:
    return TRANSLATIONS.get(lang if lang in TRANSLATIONS else "en", TRANSLATIONS["en"])
