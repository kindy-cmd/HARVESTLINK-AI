"""Run locally with tensorflow-cpu 2.21 and Python 3.12 to rebuild the server model."""

from hashlib import sha256
from pathlib import Path
import os

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
import tensorflow as tf
import numpy as np

source = Path("b0_final.keras")
if (
    sha256(source.read_bytes()).hexdigest()
    != "77fead840a58d9ab95b6139f7b1c5b7888019c71704c782e208e8eaa133855d8"
):
    raise ValueError("Unexpected upstream weights")
# Construct the standard layers ourselves and read only the upstream weights.
base = tf.keras.applications.EfficientNetB0(
    weights=None, include_top=False, input_shape=(224, 224, 3), pooling="avg"
)
features = tf.keras.layers.Dropout(0.3)(base.output)
model = tf.keras.Model(
    base.input, tf.keras.layers.Dense(38, activation="softmax")(features)
)
model.load_weights(source)
# Keras includes an extra 1/sqrt(std) Rescaling layer in the ImageNet
# version of B0. Fold its factor into the preceding normalization variance.
norm = next(
    layer for layer in model.layers if isinstance(layer, tf.keras.layers.Normalization)
)
weights = norm.get_weights()
print("norm", weights, flush=True)
weights[1] *= np.array([0.229, 0.224, 0.225], np.float32)
norm.set_weights(weights)
norm.finalize_state()


@tf.function(input_signature=[tf.TensorSpec((1, 224, 224, 3), tf.float32)])
def infer(image):
    return model(image, training=False)


converter = tf.lite.TFLiteConverter.from_concrete_functions(
    [infer.get_concrete_function()]
)
converter.optimizations = [tf.lite.Optimize.DEFAULT]
converter.target_spec.supported_types = [tf.float16]
converted = converter.convert()
Path("cropguard.tflite").write_bytes(converted)
print("saved", len(converted), flush=True)
