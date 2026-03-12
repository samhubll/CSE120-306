# 🚛 USCS Trailer Damage Identification Program  
This module provides an automated pipeline for detecting structural damage on trailers using a local GPU-accelerated inference server.

### 🛠 Prerequisites  
* **Docker Desktop:** Must be installed and running.  
    * Ensure **WSL 2 Integration** is enabled in *Settings > Resources*.  
    * If you encounter a "Daemon Connection" error, run VS Code as Administrator.  
* **Python 3.12+:** Ensure you have disabled "App Execution Aliases" in Windows settings if `python` opens the Microsoft Store.  
* **Inference CLI:** Install via pip:  
    ```bash  
    pip install inference supervision opencv-python requests  
    ```

---

### 🚀 Execution Instructions

Follow these steps to initialize the environment and run the detection pipeline:

1.  **Start Docker Desktop** Launch the Docker Desktop application and ensure the engine is fully initialized (the status icon should be green).  
     
2.  **Launch the Inference Server** Open a terminal window and start the local inference container:  
    ```bash  
    inference server start  
    ```  
    *(Keep this terminal open while processing images.)*

3.  **Run the Analysis Pipeline** Open a **second terminal** window, navigate to your script directory, and execute:  
    ```bash  
    python your_script_name.py  
    ```

---

### 📂 Directory structure  
The script expects the following organization:  
* **Target Images:** `...Test Image Set`  
* **Inference Data:** `...Detection_Results` (Contains `.json` outputs from the model)  
* **Output:** `...Annotated_Images` (Generated automatically by the script)

---

### 💡 Pro-Tips & Troubleshooting  
* **Confidence Tuning:** The `CONFIDENCE_THRESHOLD` is set to **0.40**. Adjust this value if you are seeing too many false positives or missing smaller dents.  
* **Resource Management:** If you experience lag, check Docker's memory allocation. WSL 2 can sometimes compete for RAM with high-demand applications (like Valorant or heavy IDEs).  
* **File Extensions:** The script is configured to look for `.jpg` and `.jpeg`. Ensure your dataset follows this naming convention.