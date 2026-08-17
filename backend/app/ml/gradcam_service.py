import os
import uuid
import numpy as np
from PIL import Image
from typing import Optional, Tuple
import torch
import torch.nn.functional as F
import scipy.ndimage as ndimage
from app.ml.model_loader import ModelLoader
from app.ml.preprocessing_service import PreprocessingService
from app.config import settings

class GradCAMService:
    def __init__(self):
        self.loader = ModelLoader.get_instance()
        self.preprocessor = PreprocessingService()

    def generate_gradcam(self, pil_image: Image.Image, target_class_idx: int) -> Tuple[np.ndarray, Image.Image]:
        """
        Generates Grad-CAM heatmap array and overlay image for given class index.
        """
        model = self.loader.model
        device = self.loader.device

        input_tensor = self.preprocessor.preprocess_image(pil_image).to(device)
        input_tensor.requires_grad = True

        gradients = []
        activations = []

        def save_gradient(grad):
            gradients.append(grad)

        # Target layer: last Conv2d block in features
        target_layer = model.features[-1]

        def forward_hook(module, input, output):
            activations.append(output)
            output.register_hook(save_gradient)

        handle = target_layer.register_forward_hook(forward_hook)

        model.zero_grad()
        output = model(input_tensor)
        
        one_hot = torch.zeros((1, output.size(-1)), dtype=torch.float32).to(device)
        one_hot[0][target_class_idx] = 1.0

        score = torch.sum(one_hot * output)
        score.backward()

        handle.remove()

        grad = gradients[0].cpu().data.numpy()[0]
        act = activations[0].cpu().data.numpy()[0]

        weights = np.mean(grad, axis=(1, 2))
        cam = np.zeros(act.shape[1:], dtype=np.float32)

        for i, w in enumerate(weights):
            cam += w * act[i, :, :]

        cam = np.maximum(cam, 0)
        if np.max(cam) != 0:
            cam = cam / np.max(cam)

        # Resize heatmap to match original image dimensions
        orig_w, orig_h = pil_image.size
        heatmap_resized = ndimage.zoom(cam, (orig_h / cam.shape[0], orig_w / cam.shape[1]), order=1)
        heatmap_resized = np.clip(heatmap_resized, 0, 1)

        # Create overlay image
        np_img = np.array(pil_image.convert("RGB"))
        heatmap_colored = np.zeros_like(np_img, dtype=np.uint8)
        heatmap_colored[:, :, 0] = (heatmap_resized * 255).astype(np.uint8)  # Red channel emphasis
        heatmap_colored[:, :, 1] = ((1 - heatmap_resized) * 50).astype(np.uint8)

        overlay = (np_img * 0.6 + heatmap_colored * 0.4).astype(np.uint8)
        overlay_pil = Image.fromarray(overlay)

        return heatmap_resized, overlay_pil
