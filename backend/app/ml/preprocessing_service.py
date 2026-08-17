from PIL import Image
import torch
import torchvision.transforms as transforms
from app.ml.model_loader import ModelLoader
from app.core.exceptions import ModelInferenceError

class PreprocessingService:
    def __init__(self):
        loader = ModelLoader.get_instance()
        cfg = loader.preprocessing_config
        
        input_size = cfg.get("input_size", 300)
        mean = cfg.get("mean", [0.485, 0.456, 0.406])
        std = cfg.get("std", [0.229, 0.224, 0.225])

        self.transform_pipeline = transforms.Compose([
            transforms.Resize((input_size, input_size)),
            transforms.ToTensor(),
            transforms.Normalize(mean=mean, std=std)
        ])

    def preprocess_image(self, pil_image: Image.Image) -> torch.Tensor:
        """
        Converts PIL Image to normalized PyTorch float tensor [1, 3, 300, 300].
        """
        try:
            if pil_image.mode != "RGB":
                pil_image = pil_image.convert("RGB")
            tensor = self.transform_pipeline(pil_image)
            return tensor.unsqueeze(0)  # Add batch dimension
        except Exception as e:
            raise ModelInferenceError(f"Image preprocessing failed: {str(e)}")
