# Clinical Risk Threshold Configurations
RISK_THRESHOLDS = {
    "NonDemented": {
        "base_risk": "LOW",
        "score_range": (0.0, 25.0),
        "description": "No significant signs of dementia detected. Maintain routine cognitive wellness."
    },
    "VeryMildDemented": {
        "base_risk": "MODERATE",
        "score_range": (25.0, 50.0),
        "description": "Very mild cognitive decline observed. Recommended periodic monitoring and cognitive exercise."
    },
    "MildDemented": {
        "base_risk": "HIGH",
        "score_range": (50.0, 75.0),
        "description": "Mild dementia features detected. Consultation with a neurologist recommended."
    },
    "ModerateDemented": {
        "base_risk": "CRITICAL",
        "score_range": (75.0, 100.0),
        "description": "Moderate dementia features present. Urgent medical consultation and care planning required."
    }
}

LOW_CONFIDENCE_THRESHOLD = 0.60
HIGH_RISK_CLASSES_FOR_ALERT = {"MildDemented", "ModerateDemented"}
