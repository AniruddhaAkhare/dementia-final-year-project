from typing import Dict, Any, Tuple
import torch
import torch.nn.functional as F
from PIL import Image
from app.ml.model_loader import ModelLoader
from app.ml.preprocessing_service import PreprocessingService
from app.core.exceptions import ModelInferenceError

class InferenceService:
    def __init__(self):
        self.loader = ModelLoader.get_instance()
        self.preprocessor = PreprocessingService()

    def predict_pil(self, pil_image: Image.Image) -> Dict[str, Any]:
        """
        Runs deterministic forward pass on preprocessed PIL image.
        Returns dictionary with predicted_class, predicted_index, confidence, and probability distribution.
        """
        image_tensor = self.preprocessor.preprocess_image(pil_image)
        image_tensor = image_tensor.to(self.loader.device)

        with torch.no_grad():
            try:
                logits = self.loader.model(image_tensor)
                probs = F.softmax(logits, dim=1).squeeze(0)
            except Exception as e:
                raise ModelInferenceError(f"Model forward pass error: {str(e)}")

        probs_list = probs.cpu().numpy().tolist()
        class_labels = self.loader.class_labels

        prob_dict = {label: float(prob) for label, prob in zip(class_labels, probs_list)}
        max_idx = int(torch.argmax(probs).item())
        predicted_class = class_labels[max_idx]
        confidence = float(probs[max_idx].item())

        return {
            "predicted_class": predicted_class,
            "predicted_class_index": max_idx,
            "confidence": round(confidence, 4),
            "probabilities": {k: round(v, 4) for k, v in prob_dict.items()},
            "checkpoint_hash": self.loader.checkpoint_hash
        }
