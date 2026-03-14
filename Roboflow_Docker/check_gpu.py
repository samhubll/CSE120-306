import torch
import inference

print("--- System Check ---")
print(f"PyTorch Version: {torch.__version__}")

# Check if CUDA (NVIDIA GPU support) is available
gpu_available = torch.cuda.is_available()
print(f"GPU Accelerated: {'✅ YES' if gpu_available else '❌ NO (Using CPU)'}")

if gpu_available:
    print(f"GPU Device: {torch.cuda.get_device_name(0)}")

print("\n--- Inference Library Check ---")
try:
    # Try to list local models to see if the library is linked
    from inference.core.registries.roboflow import RoboflowModelRegistry
    print("Inference Library: ✅ Linked successfully")
except Exception as e:
    print(f"Inference Library: ❌ Error: {e}")