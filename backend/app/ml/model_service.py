import os
import re
import csv
import logging
from typing import List, Dict, Any, Tuple, Optional
import numpy as np
import pandas as pd
from sklearn import preprocessing
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier

logger = logging.getLogger(__name__)

# Canonical disease normalization mapping
DISEASE_NAME_MAP = {
    "Diabetes ": "Diabetes",
    "Dimorphic hemmorhoids(piles)": "Dimorphic hemorrhoids(piles)",
}

def format_symptom_name(raw: str) -> str:
    """Format snake_case symptom key to Title Case human readable string."""
    return raw.replace("_", " ").strip().title()

def categorize_symptom(symptom: str) -> str:
    """Assign an intuitive clinical category to each symptom."""
    s = symptom.lower()
    if any(k in s for k in ["cough", "breath", "phlegm", "sneez", "throat", "chest", "runny", "sinus", "congest"]):
        return "Respiratory"
    if any(k in s for k in ["stomach", "vomit", "acid", "digest", "diarrh", "abdom", "nausea", "appetite", "constip", "bowel", "belly"]):
        return "Gastrointestinal"
    if any(k in s for k in ["rash", "itch", "skin", "eruption", "ooze", "spot", "blister", "peel", "nail", "blackhead"]):
        return "Dermatological"
    if any(k in s for k in ["headache", "dizz", "balance", "sensorium", "vision", "speech", "paralysis", "unstead"]):
        return "Neurological"
    if any(k in s for k in ["joint", "muscle", "back_pain", "neck", "knee", "hip", "cramp", "stiff", "movement", "walk"]):
        return "Musculoskeletal"
    if any(k in s for k in ["urine", "micturition", "bladder", "yellow", "liver"]):
        return "Hepatic & Renal"
    return "General & Systemic"


class HealthcareMLService:
    def __init__(self, data_dir: str = "Data", master_data_dir: str = "MasterData"):
        self.data_dir = data_dir
        self.master_data_dir = master_data_dir
        
        self.symptom_columns: List[str] = []
        self.symptom_dict: Dict[str, int] = {}
        self.symptoms_metadata: List[Dict[str, Any]] = []
        
        self.severity_dict: Dict[str, int] = {}
        self.description_dict: Dict[str, str] = {}
        self.precaution_dict: Dict[str, List[str]] = {}
        
        self.label_encoder = preprocessing.LabelEncoder()
        self.dt_model: Optional[DecisionTreeClassifier] = None
        self.rf_model: Optional[RandomForestClassifier] = None
        self.reduced_data: Optional[pd.DataFrame] = None
        
        self.is_initialized = False

    def normalize_disease_name(self, name: str) -> str:
        cleaned = name.strip()
        return DISEASE_NAME_MAP.get(cleaned, cleaned)

    def load_metadata(self):
        """Loads symptom severity, disease descriptions, and precautions."""
        # 1. Severity
        sev_path = os.path.join(self.master_data_dir, "Symptom_severity.csv")
        if not os.path.exists(sev_path):
            sev_path = os.path.join(self.master_data_dir, "symptom_severity.csv")
            
        if os.path.exists(sev_path):
            with open(sev_path, mode="r", encoding="utf-8") as f:
                reader = csv.reader(f)
                for row in reader:
                    if len(row) >= 2:
                        sym = row[0].strip().lower().replace(" ", "_")
                        try:
                            self.severity_dict[sym] = int(row[1].strip())
                        except ValueError:
                            pass

        # 2. Descriptions
        desc_path = os.path.join(self.master_data_dir, "symptom_Description.csv")
        if os.path.exists(desc_path):
            with open(desc_path, mode="r", encoding="utf-8") as f:
                reader = csv.reader(f)
                for row in reader:
                    if len(row) >= 2:
                        dis = self.normalize_disease_name(row[0])
                        self.description_dict[dis] = row[1].strip()

        # 3. Precautions
        prec_path = os.path.join(self.master_data_dir, "symptom_precaution.csv")
        if os.path.exists(prec_path):
            with open(prec_path, mode="r", encoding="utf-8") as f:
                reader = csv.reader(f)
                for row in reader:
                    if len(row) >= 2:
                        dis = self.normalize_disease_name(row[0])
                        prec_list = [p.strip().capitalize() for p in row[1:] if p.strip()]
                        self.precaution_dict[dis] = prec_list

    def initialize(self):
        """Loads data and fits ML models (Decision Tree & Random Forest)."""
        train_path = os.path.join(self.data_dir, "Training.csv")
        if not os.path.exists(train_path):
            raise FileNotFoundError(f"Training dataset not found at {train_path}")

        self.load_metadata()

        df_train = pd.read_csv(train_path)
        # Drop unnamed columns if any
        df_train = df_train.loc[:, ~df_train.columns.str.contains('^Unnamed')]

        self.symptom_columns = [c for c in df_train.columns if c != "prognosis"]
        self.symptom_dict = {sym: idx for idx, sym in enumerate(self.symptom_columns)}

        # Prepare metadata for API consumption
        self.symptoms_metadata = []
        for sym in self.symptom_columns:
            sev = self.severity_dict.get(sym, 3)
            self.symptoms_metadata.append({
                "id": sym,
                "name": format_symptom_name(sym),
                "category": categorize_symptom(sym),
                "severity": sev
            })

        # Clean target prognosis names
        df_train["cleaned_prognosis"] = df_train["prognosis"].apply(self.normalize_disease_name)
        
        X = df_train[self.symptom_columns]
        y_raw = df_train["cleaned_prognosis"]
        
        y = self.label_encoder.fit_transform(y_raw)

        # Reduced data matrix for characteristic symptom mapping
        self.reduced_data = df_train.groupby("cleaned_prognosis")[self.symptom_columns].max()

        # Decision Tree model (retaining original methodology)
        self.dt_model = DecisionTreeClassifier(random_state=42)
        self.dt_model.fit(X, y)

        # Random Forest model (ensemble for robust calibrated probabilities)
        self.rf_model = RandomForestClassifier(n_estimators=100, random_state=42)
        self.rf_model.fit(X, y)

        self.is_initialized = True
        logger.info(f"HealthcareMLService initialized with {len(self.symptom_columns)} symptoms and {len(self.label_encoder.classes_)} diseases.")

    def get_all_symptoms(self) -> List[Dict[str, Any]]:
        return self.symptoms_metadata

    def get_all_conditions(self) -> List[Dict[str, Any]]:
        conditions = []
        for cls_name in self.label_encoder.classes_:
            conditions.append({
                "name": cls_name,
                "description": self.get_description(cls_name),
                "precautions": self.get_precautions(cls_name)
            })
        return conditions

    def get_description(self, condition: str) -> str:
        norm = self.normalize_disease_name(condition)
        return self.description_dict.get(norm, f"{norm} is a medical condition that should be evaluated by a certified healthcare professional.")

    def get_precautions(self, condition: str) -> List[str]:
        norm = self.normalize_disease_name(condition)
        default_prec = ["Consult a certified physician", "Rest and stay well hydrated", "Avoid self-medication", "Monitor symptom progression"]
        return self.precaution_dict.get(norm, default_prec)

    def calculate_severity(self, symptoms: List[str], duration_days: int) -> Tuple[float, str, str]:
        """
        Preserves original project formula:
        sum = sum of severities
        score = (sum * days) / (len(symptoms) + 1)
        score > 13 -> Doctor consultation required
        """
        valid_syms = [s.strip().lower().replace(" ", "_") for s in symptoms if s.strip().lower().replace(" ", "_") in self.symptom_dict]
        if not valid_syms:
            return 0.0, "Mild", "Maintain healthy lifestyle and monitor symptoms"

        sev_sum = sum(self.severity_dict.get(s, 3) for s in valid_syms)
        days = max(1, duration_days)
        score = round((sev_sum * days) / (len(valid_syms) + 1), 2)

        if score > 18:
            level = "Severe"
            recommendation = "Urgent consultation with a licensed doctor is strongly recommended."
        elif score > 13:
            level = "Moderate to High"
            recommendation = "You should schedule a consultation with a qualified doctor."
        elif score > 7:
            level = "Moderate"
            recommendation = "Take precautions, rest, and consult a healthcare provider if symptoms persist."
        else:
            level = "Mild"
            recommendation = "Symptoms appear mild. Practice recommended precautions and self-care."

        return score, level, recommendation

    def find_matching_symptoms(self, query: str) -> List[str]:
        """Pattern matching for symptoms (enhanced version of check_pattern)."""
        clean = query.strip().lower().replace(" ", "_")
        exact = [s for s in self.symptom_columns if s == clean]
        if exact:
            return exact
        
        # Substring / regex search
        try:
            pattern = re.compile(clean)
            matches = [s for s in self.symptom_columns if pattern.search(s)]
            if matches:
                return matches
        except Exception:
            pass

        # Split words search
        words = clean.split("_")
        partial_matches = []
        for s in self.symptom_columns:
            if all(w in s for w in words if len(w) > 2):
                partial_matches.append(s)
        return partial_matches

    def get_characteristic_symptoms(self, condition: str) -> List[str]:
        """Returns symptoms that typically present with the specified condition."""
        norm = self.normalize_disease_name(condition)
        if self.reduced_data is not None and norm in self.reduced_data.index:
            row = self.reduced_data.loc[norm]
            return list(row[row > 0].index)
        return []

    def predict(self, symptoms: List[str], duration_days: int = 1) -> Dict[str, Any]:
        """
        Multi-model inference incorporating:
        1. Decision Tree (exact original classifier)
        2. Random Forest (calibrated probabilistic distribution)
        3. Symptom overlap against reduced characteristic matrix
        """
        if not self.is_initialized:
            self.initialize()

        # Sanitize and validate symptoms
        valid_symptoms = []
        for s in symptoms:
            cleaned = s.strip().lower().replace(" ", "_")
            if cleaned in self.symptom_dict:
                valid_symptoms.append(cleaned)
            else:
                matches = self.find_matching_symptoms(cleaned)
                if matches:
                    valid_symptoms.append(matches[0])

        valid_symptoms = list(dict.fromkeys(valid_symptoms))  # Deduplicate

        if not valid_symptoms:
            raise ValueError("No recognized symptoms provided. Please select valid symptoms from the clinical dictionary.")

        # Construct 132-dim binary feature vector as DataFrame with feature names
        vector = np.zeros(len(self.symptom_columns))
        for s in valid_symptoms:
            idx = self.symptom_dict[s]
            vector[idx] = 1.0

        vector_df = pd.DataFrame([vector], columns=self.symptom_columns)

        # 1. Decision tree prediction
        dt_pred_idx = self.dt_model.predict(vector_df)[0]
        dt_pred_condition = self.label_encoder.inverse_transform([dt_pred_idx])[0]

        # 2. Random forest prediction and probabilities
        rf_probs = self.rf_model.predict_proba(vector_df)[0]
        top_indices = np.argsort(rf_probs)[::-1]
        
        top1_idx = top_indices[0]
        top1_condition = self.label_encoder.inverse_transform([top1_idx])[0]
        top1_prob = float(rf_probs[top1_idx])

        top2_idx = top_indices[1]
        top2_condition = self.label_encoder.inverse_transform([top2_idx])[0]
        top2_prob = float(rf_probs[top2_idx])

        # Characteristic symptom matching
        char_syms = self.get_characteristic_symptoms(top1_condition)
        matched_char = [s for s in valid_symptoms if s in char_syms]
        overlap_ratio = len(matched_char) / max(len(char_syms), 1)

        # Calibrated composite confidence calculation
        # If RF probability is high and symptoms match typical profile:
        composite_confidence = round(float(0.65 * top1_prob + 0.35 * min(1.0, overlap_ratio * 1.2)), 3)
        composite_confidence = max(0.40, min(0.99, composite_confidence))

        # Check secondary prediction
        secondary = None
        if top2_prob > 0.15 or (dt_pred_condition != top1_condition):
            secondary = top2_condition if top2_condition != top1_condition else dt_pred_condition

        # Suggested follow-up symptoms (symptoms characteristic of the condition not yet selected)
        unreported_char_syms = [s for s in char_syms if s not in valid_symptoms]
        suggested_followups = unreported_char_syms[:5]

        # Severity
        sev_score, sev_level, urgency = self.calculate_severity(valid_symptoms, duration_days)

        # Transparent explanation
        explanation = (
            f"Prediction reflects Decision Tree and Random Forest ensemble analysis "
            f"({round(top1_prob * 100, 1)}% model probability score). "
            f"You reported {len(matched_char)} of {len(char_syms)} key symptoms typical of {top1_condition}."
        )

        return {
            "primary_prediction": top1_condition,
            "secondary_prediction": secondary,
            "confidence": composite_confidence,
            "confidence_explanation": explanation,
            "symptoms_submitted": valid_symptoms,
            "symptoms_formatted": [format_symptom_name(s) for s in valid_symptoms],
            "severity_score": sev_score,
            "severity_level": sev_level,
            "urgency_recommendation": urgency,
            "description": self.get_description(top1_condition),
            "precautions": self.get_precautions(top1_condition),
            "suggested_followups": [format_symptom_name(s) for s in suggested_followups],
            "disclaimer": (
                "IMPORTANT MEDICAL DISCLAIMER: This assessment is an automated AI decision-support indicator "
                "intended exclusively for educational and triage guidance. It is NOT a definitive clinical diagnosis. "
                "Always consult a licensed medical doctor for diagnosis, treatment, and clinical evaluation."
            )
        }

# Global singleton instance
ml_service = HealthcareMLService()
