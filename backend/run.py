import os
import sys

# Ensure backend root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

if __name__ == "__main__":
    import uvicorn
    print("Starting Dementia AI Clinical Intelligence Platform Backend Server...")
    print("Documentation available at: http://127.0.0.1:8000/api/v1/docs")
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
