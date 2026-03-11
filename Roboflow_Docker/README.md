# 🚛 USCS Trailer Damage Identification Program

This module provides an automated pipeline for detecting structural damage on trailers using a local GPU-accelerated inference server.

## 🛠 Prerequisites

1. **Docker Desktop**: Must be installed and running.  
  - Ensure **WSL 2 Integration** is enabled in Settings > Resources.  
  - If you encounter a "Daemon Connection" error, run VS Code as **Administrator**.  
2. **Python 3.12+**: Ensure you have disabled "App Execution Aliases" in Windows settings if `python` opens the Microsoft Store.  
3. **Inference CLI**: Install via pip:  
  ```bash  
  pip install inference supervision opencv-python requests