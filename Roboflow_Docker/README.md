# 🚛 USCS Trailer Damage Identification Program

This module provides an automated pipeline for detecting structural damage on trailers using a local GPU-accelerated inference server.

### 🛠 Prerequisites

-   **Docker Desktop:** Must be installed and running.   
        * Ensure **WSL 2 Integration** is enabled in *Settings > Resources*. 
-   **Python 3.12+:** Ensure you have disabled "App Execution Aliases" in Windows settings if `python` opens the Microsoft Store. 
-   **Libraries:** Install the heavy-duty dependencies directly to your Python path:   
        `pip install inference supervision opencv-python`
        `pip install inference supervision opencv-python-headless` (FOR CODESPACE)

        `sudo apt-get update
        sudo apt-get install -y libgl1
        sudo apt-get install -y libglib2.0-0` (if you are having trouble with CV2)

---

### 🔑 Setup: Roboflow API Key

To communicate with your local Docker container, the script requires your **Private API Key**: 

1.  Go to [Roboflow Settings](https://app.roboflow.com/settings/api). 
2.  Copy your **Private API Key**. 
3.  Paste it into the `ROBOFLOW_API_KEY` variable at the top of your script.

---

### 🔍 Environment Validation (Pre-Flight Check)

Before running the main detection script, run the validation tool to ensure your Python path, AI libraries, and Hardware Acceleration are correctly linked.

**Run the check:**

```
check_gpu.py
```

**What the results mean:**

-   **GPU Accelerated: ✅ YES** -> Optimal performance using NVIDIA CUDA.
    
-   **GPU Accelerated: ❌ NO** -> System is functional but running on CPU (Expect slower processing).
    
-   **Inference Library: ✅ Linked** -> Software dependencies are correctly installed.
    

---

### 🚀 Execution Instructions

1.  **Start Docker Desktop** Launch the app and wait for the engine status icon in the bottom-left to turn **green**.   
      
2.  **Launch the Inference Server** Open a terminal and start the local inference container:   
`inference server start`         
    *(Leave this terminal window open!)*

3.  **Run the Analysis Pipeline** Open a **second terminal** and execute your script:   
`rofoflow_script.py`     

---

### 🔄 How the Automatic Pipeline Works

The script now follows an **Image-First** workflow to make adding new data seamless: 

-   **Scan:** It checks the `Test Image Set` folder for any `.jpg` or `.jpeg` files. 
-   **Smart Check:** It looks for a matching result in the `Detection_Results` folder. 
-   **Auto-Inference:** If no result exists (e.g., you just dropped a new image in), it automatically sends the image to your **Local Docker Server** and saves the response as a JSON cache. 
-   **Annotate:** It filters for damage with a **0.40 confidence threshold** and saves the labeled visual to `Annotated_Images`.

---

### 📂 Directory Structure

-   **Input:** `...Test Image Set` (Place raw photos here) 
-   **Cache:** `...Detection_Results` (Stores AI data to prevent redundant processing) 
-   **Output:** `...Annotated_Images` (Final visual results with DAMAGE/CLEAN prefixes)

---

### 💡 Troubleshooting

-   **ModuleNotFoundError:** Ensure you are running the script with the same Python path used during the `pip install` step. 
-   **Port 9001 Conflict:** If the inference server fails to start, ensure no other service is using port 9001. 
-   **WSL 2 Memory:** If Docker feels sluggish, you can limit its RAM usage in your `.wslconfig` file to prevent it from competing with other apps.
-   cv2 ImportError (libGL.so.1): You are using standard OpenCV in a cloud environment. Run pip uninstall opencv-python followed by pip install opencv-python-headless.
-  yError: 'class': If you get an error reading older JSON cache files, simply delete the Detection_Results folder to force the script to generate fresh, correctly formatted data.
-  No Module Named 'supervision': Ensure you installed the dependencies in the same terminal/virtual environment you are using to run the script.
