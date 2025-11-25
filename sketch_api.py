# sketch_api.py
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
import torch
import torch.nn as nn
import torch.nn.functional as F
import functools
import io, os, uuid, cv2, numpy as np

# ─────────────────────────────────────────────
# 🧩 Anime2Sketch Model Architecture
# ─────────────────────────────────────────────
class UnetSkipConnectionBlock(nn.Module):
    def __init__(self, outer_nc, inner_nc, input_nc=None,
                 submodule=None, outermost=False, innermost=False, 
                 norm_layer=nn.BatchNorm2d, use_dropout=False):
        super(UnetSkipConnectionBlock, self).__init__()
        self.outermost = outermost
        if type(norm_layer) == functools.partial:
            use_bias = norm_layer.func == nn.InstanceNorm2d
        else:
            use_bias = norm_layer == nn.InstanceNorm2d
        if input_nc is None:
            input_nc = outer_nc
        downconv = nn.Conv2d(input_nc, inner_nc, kernel_size=4, stride=2, padding=1, bias=use_bias)
        downrelu = nn.LeakyReLU(0.2, True)
        downnorm = norm_layer(inner_nc)
        uprelu = nn.ReLU(True)
        upnorm = norm_layer(outer_nc)

        if outermost:
            upconv = nn.ConvTranspose2d(inner_nc * 2, outer_nc, kernel_size=4, stride=2, padding=1)
            down = [downconv]
            up = [uprelu, upconv, nn.Tanh()]
            model = down + [submodule] + up
        elif innermost:
            upconv = nn.ConvTranspose2d(inner_nc, outer_nc, kernel_size=4, stride=2, padding=1, bias=use_bias)
            down = [downrelu, downconv]
            up = [uprelu, upconv, upnorm]
            model = down + up
        else:
            upconv = nn.ConvTranspose2d(inner_nc * 2, outer_nc, kernel_size=4, stride=2, padding=1, bias=use_bias)
            down = [downrelu, downconv, downnorm]
            up = [uprelu, upconv, upnorm]
            if use_dropout:
                model = down + [submodule] + up + [nn.Dropout(0.5)]
            else:
                model = down + [submodule] + up
        self.model = nn.Sequential(*model)

    def forward(self, x):
        if self.outermost:
            return self.model(x)
        else:
            return torch.cat([x, self.model(x)], 1)


class UnetGenerator(nn.Module):
    def __init__(self, input_nc, output_nc, num_downs, ngf=64, norm_layer=nn.BatchNorm2d, use_dropout=False):
        super(UnetGenerator, self).__init__()
        unet_block = UnetSkipConnectionBlock(ngf * 8, ngf * 8, input_nc=None, submodule=None, norm_layer=norm_layer, innermost=True)
        for _ in range(num_downs - 5):
            unet_block = UnetSkipConnectionBlock(ngf * 8, ngf * 8, input_nc=None, submodule=unet_block, norm_layer=norm_layer, use_dropout=use_dropout)
        unet_block = UnetSkipConnectionBlock(ngf * 4, ngf * 8, input_nc=None, submodule=unet_block, norm_layer=norm_layer)
        unet_block = UnetSkipConnectionBlock(ngf * 2, ngf * 4, input_nc=None, submodule=unet_block, norm_layer=norm_layer)
        unet_block = UnetSkipConnectionBlock(ngf, ngf * 2, input_nc=None, submodule=unet_block, norm_layer=norm_layer)
        self.model = UnetSkipConnectionBlock(output_nc, ngf, input_nc=input_nc, submodule=unet_block, outermost=True, norm_layer=norm_layer)

    def forward(self, input):
        return self.model(input)


# ─────────────────────────────────────────────
# ⚙️ Initialize FastAPI
# ─────────────────────────────────────────────
app = FastAPI(title="Artistic Pencil Sketch API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

os.makedirs("uploads", exist_ok=True)
os.makedirs("weights", exist_ok=True)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model = None
model_loaded = False


# ─────────────────────────────────────────────
# 🎨 Load Model
# ─────────────────────────────────────────────
def load_model():
    global model, model_loaded
    try:
        norm_layer = functools.partial(nn.InstanceNorm2d, affine=False, track_running_stats=False)
        net = UnetGenerator(3, 1, 8, 64, norm_layer=norm_layer, use_dropout=False)
        
        weight_path = 'weights/netG.pth'
        if os.path.exists(weight_path):
            ckpt = torch.load(weight_path, map_location=device)
            new_ckpt = {}
            for key in ckpt.keys():
                new_ckpt[key.replace('module.', '')] = ckpt[key]
            net.load_state_dict(new_ckpt)
            net.to(device)
            net.eval()
            model = net
            model_loaded = True
            print("✅ Anime2Sketch model loaded successfully")
        else:
            print("⚠️ Model weights not found. Download from: https://drive.google.com/drive/folders/1Srf-WYUixK0wiUddc9y3pNKHHno5PN6R")
    except Exception as e:
        print(f"❌ Failed to load model: {e}")

load_model()


# ─────────────────────────────────────────────
# 🖼️ Image Processing
# ─────────────────────────────────────────────
def preprocess_image(image_pil, load_size=512):
    original_size = image_pil.size
    if load_size > 0:
        image_pil = image_pil.resize((load_size, load_size), Image.BICUBIC)
    image_np = np.array(image_pil).astype(np.float32) / 255.0
    image_np = (image_np - 0.5) / 0.5
    if len(image_np.shape) == 2:
        image_np = np.stack([image_np] * 3, axis=0)
    else:
        image_np = np.transpose(image_np, (2, 0, 1))
    tensor = torch.from_numpy(image_np).unsqueeze(0).float()
    return tensor, original_size


def tensor_to_numpy(tensor):
    image_numpy = tensor[0].cpu().float().numpy()
    if image_numpy.shape[0] == 1:
        image_numpy = np.tile(image_numpy, (3, 1, 1))
    image_numpy = (np.transpose(image_numpy, (1, 2, 0)) + 1) / 2.0 * 255.0
    return image_numpy.astype(np.uint8)


# ─────────────────────────────────────────────
# 🎨 Artistic Pencil Enhancement
# ─────────────────────────────────────────────
def apply_artistic_pencil_effect(image_np, intensity=1.3, detail_level=1.4):
    if len(image_np.shape) == 3:
        gray = cv2.cvtColor(image_np, cv2.COLOR_RGB2GRAY)
    else:
        gray = image_np
    
    inverted = 255 - gray
    blurred = cv2.GaussianBlur(inverted, (21, 21), 0)
    
    def dodge_blend(front, back):
        result = front * 255 / (255 - back + 1)
        result[result > 255] = 255
        result[back == 255] = 255
        return result.astype(np.uint8)
    
    sketch = dodge_blend(blurred, gray)
    sketch = cv2.convertScaleAbs(sketch, alpha=intensity, beta=0)
    
    textured = cv2.bilateralFilter(sketch, 9, 75, 75)
    sketch = cv2.addWeighted(textured, 0.7, sketch, 0.3, 0)
    
    noise = np.random.randn(*sketch.shape) * 5
    sketch = np.clip(sketch + noise * 0.25, 0, 255).astype(np.uint8)
    
    gaussian = cv2.GaussianBlur(sketch, (0, 0), 2.0)
    sharpened = cv2.addWeighted(sketch, 1.0 + detail_level, gaussian, -detail_level, 0)
    sharpened = np.clip(sharpened, 0, 255).astype(np.uint8)
    
    paper = np.random.normal(250, 8, sharpened.shape).astype(np.uint8)
    final = cv2.addWeighted(sharpened, 0.92, paper, 0.08, 0)
    
    rows, cols = final.shape
    kernel_x = cv2.getGaussianKernel(cols, cols/2)
    kernel_y = cv2.getGaussianKernel(rows, rows/2)
    kernel = kernel_y * kernel_x.T
    mask = kernel / kernel.max()
    final = (final * (0.3 + 0.7 * mask)).astype(np.uint8)
    
    return cv2.cvtColor(final, cv2.COLOR_GRAY2RGB)


def opencv_fallback(img_cv, intensity=1.2):
    gray = cv2.cvtColor(img_cv, cv2.COLOR_BGR2GRAY)
    inverted = cv2.bitwise_not(gray)
    blur = cv2.GaussianBlur(inverted, (21, 21), 0)
    sketch = cv2.divide(gray, 255 - blur, scale=256)
    sketch = cv2.GaussianBlur(sketch, (3, 3), 0)
    sketch = cv2.convertScaleAbs(sketch, alpha=intensity, beta=5)
    paper = np.random.normal(245, 10, sketch.shape).astype(np.uint8)
    sketch = cv2.addWeighted(sketch, 0.93, paper, 0.07, 0)
    return cv2.cvtColor(sketch, cv2.COLOR_GRAY2BGR)


# ─────────────────────────────────────────────
# 🚀 API Endpoints
# ─────────────────────────────────────────────
@app.get("/")
async def root():
    return {"message": "Artistic Pencil Sketch API", "model_loaded": model_loaded}


@app.post("/generate-sketch")
async def generate_sketch(image: UploadFile = File(...), intensity: float = 1.3, detail_level: float = 1.4, load_size: int = 512):
    try:
        intensity = max(0.5, min(2.5, intensity))
        detail_level = max(0.3, min(2.5, detail_level))
        
        contents = await image.read()
        image_pil = Image.open(io.BytesIO(contents)).convert('RGB')
        
        result_np = None
        
        if model_loaded and model is not None:
            try:
                img_tensor, original_size = preprocess_image(image_pil, load_size)
                img_tensor = img_tensor.to(device)
                
                with torch.no_grad():
                    output_tensor = model(img_tensor)
                
                sketch_np = tensor_to_numpy(output_tensor)
                result_np = apply_artistic_pencil_effect(sketch_np, intensity=intensity, detail_level=detail_level)
                
                result_pil = Image.fromarray(result_np)
                result_pil = result_pil.resize(original_size, Image.BICUBIC)
                result_np = np.array(result_pil)
                
                print(f"✅ Generated using Anime2Sketch model")
            except Exception as e:
                print(f"⚠️ Model failed: {e}")
                result_np = None
        
        if result_np is None:
            img_cv = cv2.cvtColor(np.array(image_pil), cv2.COLOR_RGB2BGR)
            result_np = opencv_fallback(img_cv, intensity)
            result_np = cv2.cvtColor(result_np, cv2.COLOR_BGR2RGB)
            print("🖌️ Generated using OpenCV fallback")
        
        filename = f"sketch_{uuid.uuid4().hex}.jpg"
        filepath = os.path.join("uploads", filename)
        result_bgr = cv2.cvtColor(result_np, cv2.COLOR_RGB2BGR)
        cv2.imwrite(filepath, result_bgr, [cv2.IMWRITE_JPEG_QUALITY, 95])
        
        return FileResponse(filepath, media_type="image/jpeg", filename=f"artistic_sketch_{filename}")
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate sketch: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    print("\n🎨 Starting Artistic Pencil Sketch API Server...")
    print(f"📍 Device: {device}")
    print(f"✨ Model loaded: {model_loaded}\n")
    uvicorn.run(app, host="0.0.0.0", port=8000)