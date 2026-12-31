# Crop Doctor model

EthioFarm uses a server-side adaptation of [CropGuard by Ashutosh Sononey](https://github.com/AshutoshGitMirror/plantdisease-cropguard/tree/51f3d86cc89aae132c59093f5afdfc79084c6875), distributed under the [MIT license](LICENSE). The original model uses EfficientNet-B0 and the New Plant Diseases Dataset, an augmented version of PlantVillage. EthioFarm uses the sorted keys of the upstream [class mapping](https://github.com/AshutoshGitMirror/plantdisease-cropguard/blob/51f3d86cc89aae132c59093f5afdfc79084c6875/disease_management.json) to identify the 38 output indices. The advice is written for this site. The model selects a category and does not generate the advice.

## How it works

- The browser resizes the photo to at most 512 pixels on its longest side. The authenticated server reads the JPEG and checks for sufficient size, contrast and foliage-like colors. These checks can reject valid leaves or admit a non-leaf.
- LiteRT runs the model on a 224 by 224 RGB image and its horizontal reflection. The 38 classes compete before filtering. Both views must agree with the selected crop, agree on the top class and each score at least 0.85. This is a screening threshold, not a probability that the diagnosis is correct.
- Supported classes cover maize, tomato, potato and bell pepper. Other crops, low scores and disagreements produce no clear match. The model cannot rule out disease, identify every problem or distinguish all nutrient, pest and weather damage. Any similar-looking image could yield an incorrect suggestion.
- Only written results for accepted matches go to the member's history. Images stay out of the database, static files and offline queue. The school configuration does not contact an external AI service. The service limits screening to 10 attempts per user and 100 total per 15 minutes.

## Check and rebuild

For a development check, six photos from each of the 19 supported classes in [PlantVillage](https://github.com/spMohanty/PlantVillage-Dataset/tree/master/raw/color) were passed through JPEG re-encoding at quality 80 and the classifier with the corresponding crop selected. With the full-precision model, 84 of 114 examples matched the label, 28 were inconclusive and 2 matched the wrong condition. The previous half-precision model returned 82 matches, 30 inconclusive results and 2 wrong conditions on those same examples. The two additional matches cleared the existing 0.85 threshold. The original data may overlap with training. These results do not establish field accuracy in Ethiopia. Evaluate independent local photos with agricultural advisers before relying on the tool. See [Mohanty, Hughes and Salathé (2016)](https://doi.org/10.3389/fpls.2016.01419).

The bundled `cropguard.tflite` is 16,218,128 bytes. Its SHA-256 is `cf18ec8efa728d76c7332fa7a1b726449456b96bdc09c499345c3f376f9c8557`. Phones send a compressed photo and receive text. The model stays on the server. The stock upstream TFLite file requires additional TensorFlow operations. The included conversion reads the original weights into standard layers, folds the extra rescaling into normalization and exports full-precision float32 weights with built-in operations. The server uses one CPU thread per interpreter and raw RGB values in the range 0–255.

To rebuild, use a separate empty directory and a fresh Python 3.12 environment. Copy `convert.py` there and run the commands below. The script verifies the input hash. Only the converted model is required at runtime. TensorFlow and the original weights stay outside the deployment.

```sh
python -m pip install tensorflow-cpu==2.21.0 keras==3.13.2 numpy==2.2.6
curl -fLO https://raw.githubusercontent.com/AshutoshGitMirror/plantdisease-cropguard/51f3d86cc89aae132c59093f5afdfc79084c6875/models/b0_final.keras
python convert.py
```
