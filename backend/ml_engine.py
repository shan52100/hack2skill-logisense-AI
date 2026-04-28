import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
import xgboost as xgb
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

FEATURE_NAMES = [
    "vehicle_speed", "weather_severity", "traffic_density",
    "route_distance", "historical_delay_rate", "time_of_day",
    "cargo_weight", "port_congestion",
]

RISK_MAP = {0: "LOW", 1: "MEDIUM", 2: "HIGH", 3: "CRITICAL"}
RISK_REVERSE = {v: k for k, v in RISK_MAP.items()}


class MLEngine:
    def __init__(self):
        self.rf_model = None
        self.xgb_model = None
        self.scaler = StandardScaler()
        self.is_trained = False
        self.accuracy = {}

    def _generate_data(self, n=6000):
        np.random.seed(42)
        speed = np.random.uniform(10, 100, n)
        weather = np.random.beta(2, 5, n)
        traffic = np.random.beta(3, 4, n)
        distance = np.random.uniform(100, 3000, n)
        hist_delay = np.random.beta(2, 8, n)
        hour = np.random.randint(0, 24, n)
        weight = np.random.uniform(100, 5000, n)
        congestion = np.random.beta(2, 6, n)

        speed_factor = 1 - (speed / 100)
        peak = ((hour >= 8) & (hour <= 10)) | ((hour >= 17) & (hour <= 20))
        peak_factor = np.where(peak, 0.2, 0.0)
        dist_factor = np.clip(distance / 3000, 0, 0.15)

        raw = (
            weather * 0.33 +
            traffic * 0.25 +
            speed_factor * 0.15 +
            hist_delay * 0.13 +
            congestion * 0.07 +
            peak_factor * 0.05 +
            dist_factor * 0.02
        )
        delay = np.clip(raw + np.random.normal(0, 0.04, n), 0, 1)
        labels = np.where(delay < 0.25, 0, np.where(delay < 0.5, 1, np.where(delay < 0.75, 2, 3)))

        X = np.column_stack([speed, weather, traffic, distance, hist_delay, hour, weight, congestion])
        return X, labels

    def train(self):
        logger.info("Training ML ensemble (RandomForest + XGBoost)...")
        X, y = self._generate_data()
        X_scaled = self.scaler.fit_transform(X)
        X_tr, X_te, y_tr, y_te = train_test_split(X_scaled, y, test_size=0.2, random_state=42)

        self.rf_model = RandomForestClassifier(n_estimators=120, max_depth=12, random_state=42, n_jobs=-1)
        self.rf_model.fit(X_tr, y_tr)
        rf_acc = self.rf_model.score(X_te, y_te)

        self.xgb_model = xgb.XGBClassifier(
            n_estimators=100, max_depth=6, learning_rate=0.1,
            random_state=42, eval_metric="mlogloss", verbosity=0,
        )
        self.xgb_model.fit(X_tr, y_tr)
        xgb_acc = self.xgb_model.score(X_te, y_te)

        self.accuracy = {"random_forest": round(rf_acc, 4), "xgboost": round(xgb_acc, 4)}
        self.is_trained = True
        logger.info(f"Training done — RF: {rf_acc:.3f}, XGB: {xgb_acc:.3f}")

    def predict(self, features: dict) -> dict:
        if not self.is_trained:
            self.train()

        X = np.array([[
            features.get("vehicle_speed", 60),
            features.get("weather_severity", 0.2),
            features.get("traffic_density", 0.3),
            features.get("route_distance", 500),
            features.get("historical_delay_rate", 0.1),
            features.get("time_of_day", datetime.now().hour),
            features.get("cargo_weight", 1000),
            features.get("port_congestion", 0.2),
        ]])

        Xs = self.scaler.transform(X)
        rf_p = self.rf_model.predict_proba(Xs)[0]
        xgb_p = self.xgb_model.predict_proba(Xs)[0]

        # Pad probabilities to 4 classes if needed
        def pad(p):
            out = np.zeros(4)
            out[:len(p)] = p
            return out

        rf_p, xgb_p = pad(rf_p), pad(xgb_p)
        avg = (rf_p + xgb_p) / 2
        risk_class = int(np.argmax(avg))

        delay_prob = float(avg[1] * 0.35 + avg[2] * 0.7 + avg[3] * 0.95)

        importance = dict(zip(FEATURE_NAMES, self.rf_model.feature_importances_))
        top_factors = sorted(importance.items(), key=lambda x: x[1], reverse=True)[:3]

        return {
            "risk_level": RISK_MAP[risk_class],
            "delay_probability": round(delay_prob, 3),
            "confidence": round(float(avg[risk_class]), 3),
            "probabilities": {
                "LOW": round(float(avg[0]), 3),
                "MEDIUM": round(float(avg[1]), 3),
                "HIGH": round(float(avg[2]), 3),
                "CRITICAL": round(float(avg[3]), 3),
            },
            "top_risk_factors": [(f, round(float(v), 4)) for f, v in top_factors],
        }

    def get_feature_importance(self) -> dict:
        if not self.is_trained:
            return {}
        return {k: round(float(v), 4) for k, v in zip(FEATURE_NAMES, self.rf_model.feature_importances_)}

    def get_model_stats(self) -> dict:
        return {
            "is_trained": self.is_trained,
            "models": ["RandomForest", "XGBoost"],
            "accuracy": self.accuracy,
            "features": FEATURE_NAMES,
        }


_engine = MLEngine()


def get_ml_engine() -> MLEngine:
    return _engine
