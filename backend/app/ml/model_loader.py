import os
import json
import hashlib
import torch
import torch.nn as nn
import torchvision.models as models
from app.config import settings
from app.core.exceptions import ModelLoadError
from app.core.logging import logger

class ModelLoader:
    _instance = None
    _model = None
    _device = None
    _class_labels = None
    _preprocessing_config = None
    _model_info = None
    _checkpoint_hash = None

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = ModelLoader()
            cls._instance.load_model()
        return cls._instance

    def load_model(self):
        artifact_dir = settings.MODEL_ARTIFACT_DIR
        model_path = os.path.join(artifact_dir, "model.pth")
        labels_path = os.path.join(artifact_dir, "class_labels.json")
        prep_path = os.path.join(artifact_dir, "preprocessing_config.json")
        info_path = os.path.join(artifact_dir, "model_info.json")

        if not os.path.exists(model_path):
            raise ModelLoadError(f"Model checkpoint not found at {model_path}")

        # Hash model checkpoint
        with open(model_path, "rb") as f:
            self._checkpoint_hash = hashlib.sha256(f.read()).hexdigest()

        # Load configs
        try:
            with open(labels_path, "r") as f:
                labels_data = json.load(f)
                self._class_labels = labels_data.get("classes", [])
            with open(prep_path, "r") as f:
                self._preprocessing_config = json.load(f)
            if os.path.exists(info_path):
                with open(info_path, "r") as f:
                    self._model_info = json.load(f)
            else:
                self._model_info = {}
        except Exception as e:
            raise ModelLoadError(f"Error loading model JSON configs: {str(e)}")

        # Select Device
        if settings.INFERENCE_DEVICE == "auto":
            self._device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        else:
            self._device = torch.device(settings.INFERENCE_DEVICE)

        logger.info(f"Reconstructing EfficientNet-B3 architecture on device: {self._device}")

        # Reconstruct Architecture
        model = models.efficientnet_b3(weights=None)
        in_features = model.classifier[1].in_features
        model.classifier = nn.Sequential(
            nn.Dropout(p=0.4, inplace=True),
            nn.Linear(in_features, 256),
            nn.ReLU(),
            nn.Dropout(p=0.3),
            nn.Linear(256, 4)
        )

        try:
            checkpoint = torch.load(model_path, map_location="cpu")
            if isinstance(checkpoint, dict) and "model_state_dict" in checkpoint:
                model.load_state_dict(checkpoint["model_state_dict"])
            elif isinstance(checkpoint, dict):
                model.load_state_dict(checkpoint)
            else:
                model = checkpoint

            model.to(self._device)
            model.eval()
            self._model = model
            logger.info("EfficientNet-B3 model successfully loaded into memory and set to eval mode.")
        except Exception as e:
            raise ModelLoadError(f"Failed to load model state_dict: {str(e)}")

    @property
    def model(self):
        return self._model

    @property
    def device(self):
        return self._device

    @property
    def class_labels(self):
        return self._class_labels

    @property
    def preprocessing_config(self):
        return self._preprocessing_config

    @property
    def model_info(self):
        return self._model_info

    @property
    def checkpoint_hash(self):
        return self._checkpoint_hash
