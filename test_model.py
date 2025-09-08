import numpy as np
import json
from models.model_train_13.classes import load_model

# Load model
model = load_model()

# Load labels
with open("label_list.json") as js:
    labels = json.load(js)
    actions = list(labels.keys())

print("Model input shape:", model.input_shape)
print("Model output shape:", model.output_shape)
print("Available actions:", actions)

# Test with correct input shape
test_input = np.random.random((1, 30, 218))  # batch_size=1, frames=30, features=218
try:
    prediction = model.predict(test_input)
    print("Test prediction successful!")
    print("Prediction shape:", prediction.shape)
    print("Predicted class:", np.argmax(prediction[0]))
    print("Predicted action:", actions[np.argmax(prediction[0])])
except Exception as e:
    print("Error:", e)
