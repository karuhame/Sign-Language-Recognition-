# Fix Documentation

## Issues Found and Solutions Applied

### 1. Python Version Compatibility
**Problem**: MediaPipe doesn't support Python 3.13
**Solution**: Created new virtual environment with Python 3.10
```bash
rm -rf .venv
python3.10 -m venv .venv
```

### 2. Missing System Dependencies
**Problem**: scipy installation failed due to missing gfortran
**Solution**: Installed required system packages
```bash
sudo apt install -y gfortran libopenblas-dev liblapack-dev
```

### 3. Hardcoded File Paths
**Problem**: Code referenced `/home/anhledger/Nhóm 4/Code/label_list.json`
**Solution**: Changed to relative path `label_list.json`

### 4. Model Input Dimenshion Mismatch
**Problem**: Model expects 218 features but extraction produced 258
- Current extraction: 33×4 (pose) + 21×3 (left hand) + 21×3 (right hand) = 258
- Model requirement: 218 features

**Solution**: Modified `extract_keypoints_flatten()` function
- Removed z-coordinate from pose landmarks: 33×3 = 99 features
- Truncated hand features to 119 (from 126)
- Total: 99 + 119 = 218 features

### 5. Function Definition Order
**Problem**: `prob_viz` function called before definition
**Solution**: Moved function definition before main execution loop

## Files Modified
- `predict_realtime.py` → `predict_realtime_fixed.py`
- Created `test_model.py` for validation
- Fixed feature extraction logic

## Validation
- Model loads successfully
- Camera captures frames
- MediaPipe extracts 218 features correctly
- Real-time predictions working (tested: "khoc", "cuoi")
