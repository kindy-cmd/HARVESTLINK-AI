# Crop Doctor models

EthioFarm runs two pretrained models on the server. We tested their existing weights without training on the evaluation photos. The selected crop determines which model runs. If the result remains uncertain, the site suggests how to take another photo and leaves the scan out of the member’s history.

## Potato

[Syed Mudassir Husain’s MobileNetV2](https://github.com/syedhusain-max/plant-disease-detector/tree/c196bcdff50cbaf266ca3b1c458061fb8f5b64ea) was trained using PlantVillage and PlantDoc. The [MIT notice](HUSAIN-LICENSE) covers the upstream files. For this version we copied the following files unchanged from `web/` at that revision.

| Upstream | Local file | SHA-256 |
| --- | --- | --- |
| `model.onnx` | `husain-mobilenetv2.onnx` | `c0a9be59588ff4270e0d634df3222ba12bd0984bab164151e1a42d2384019b21` |
| `centroids.bin` | `husain-centroids.bin` | `bff2b5f7069057c0b7fb71ec1ef42c8ef2567e8fbf79996180d38a094847fccb` |

ONNX Runtime uses one CPU thread and the upstream bilinear resize. The model takes unscaled RGB values and returns 38 scores and 1,280 features. As in the original app, the first view must have a cosine similarity of at least 0.57 to one of 66 reference leaf vectors. The [upstream labels](https://github.com/syedhusain-max/plant-disease-detector/blob/c196bcdff50cbaf266ca3b1c458061fb8f5b64ea/web/labels.json) assign early blight, late blight and healthy potato to indices 20, 21 and 22 respectively. These agree with EthioFarm’s existing index order.

### Initial public Holeta photo comparison

We used the 430 JPEGs in [Serdar Yardımcı’s Potato_health folder](https://github.com/yardimciserdar/Potato-Leaf-Project/tree/cf3e0e5b4926905e988fd72dd9948eb73f49a7df/Potato_health). The project attributes the photos to Holeta, Ethiopia. The folder counts match the [PotatoDR catalog](https://github.com/ShinjiMC/PotatoDR_Dataset/tree/54943ba90a66a45a66f96d74feac3923067e409a) entry for [Natnael Tilahun’s 2022 dataset, version 2](https://doi.org/10.17632/v4w72bsts5.2). We used the public folder labels. We could not independently verify individual farm locations, diagnoses or the original archive.

`Healthy (445).jpg` duplicates `Healthy (444).jpg` byte for byte. Removing it left 429 distinct images. The test simulated the website’s JPEG upload in Chromium 156 at quality 0.82, followed by the server’s Pillow JPEG encoding at quality 80. We selected potato for each photo and kept the usual screening thresholds. The MobileNetV2 leaf check changed none of the accepted results. All 429 decisions were verified again with the integrated potato classifier.

| Dataset label | Model | Correct | Wrong | No clear match |
| --- | --- | ---: | ---: | ---: |
| Late blight | CropGuard FP32 | 13 | 0 | 54 |
| Late blight | Husain MobileNetV2 | 22 | 0 | 45 |
| Healthy | CropGuard FP32 | 5 | 10 | 347 |
| Healthy | Husain MobileNetV2 | 0 | 2 | 360 |

The potato switch prioritizes nine additional late-blight detections and eight fewer false alarms. MobileNetV2 gave 405 inconclusive results, four more than CropGuard, and identified no healthy leaves correctly. Do not use this check to rule out disease. The sample has no early blight, farm identifiers or other crops. Multiple photos may show the same plant. This comparison informed model selection and cannot establish accuracy across farms.

### Second check for potato blight

If the original and mirrored views both favor the same potato blight with scores of at least 0.50 but one or both fall below 0.85, the server rotates the same image 90 degrees and checks it again. The rotated image must pass the leaf check. Both rotated views must favor the same disease as the original pair and each score at least 0.85. This second check cannot produce a healthy result. It requires no additional upload.

On the same 429 Holeta images, this change increased late-blight detections from 22 to 27 of 67. There were still 2 false alarms among 362 healthy photos. The remaining 400 photos were inconclusive. We used this sample to develop the second check, so it is not an independent accuracy test. It contains no early blight.

The change left all 18 [PlantVillage](https://github.com/spMohanty/PlantVillage-Dataset/tree/master/raw/color) and 16 [PlantDoc](https://github.com/pratikkayal/PlantDoc-Dataset/tree/master/test) potato examples we tried unchanged. Among 14 photos labeled early blight, the model suggested early blight for 6, late blight for 1 and no clear match for 7. These small samples may overlap with model training. We have no evidence of improved early-blight detection.

## Maize, tomato and bell pepper

EthioFarm uses a server-side adaptation of [CropGuard by Ashutosh Sononey](https://github.com/AshutoshGitMirror/plantdisease-cropguard/tree/51f3d86cc89aae132c59093f5afdfc79084c6875), distributed under the [MIT license](LICENSE). The original model uses EfficientNet-B0 and the New Plant Diseases Dataset, an augmented version of PlantVillage. EthioFarm uses the sorted keys of the upstream [class mapping](https://github.com/AshutoshGitMirror/plantdisease-cropguard/blob/51f3d86cc89aae132c59093f5afdfc79084c6875/disease_management.json) to identify the 38 output indices. The advice is written for this site. The model selects a category and does not generate the advice.

## How it works

- The browser resizes the photo to at most 512 pixels on its longest side. The authenticated server reads the JPEG and checks for sufficient size, contrast and foliage-like colors. These checks can reject valid leaves or admit a non-leaf.
- Each runtime checks a 224 by 224 RGB image and its horizontal reflection. The 38 classes compete before filtering. To accept a pair, both views must agree with the selected crop, agree on the top class and each score at least 0.85. A second pair is possible only for potato blight, as described above. A model score does not measure the probability that the diagnosis is correct.
- Supported classes cover maize, tomato, potato and bell pepper. Other crops, low scores and disagreements produce no clear match. The model cannot rule out disease, identify every problem or distinguish all nutrient, pest and weather damage. Any similar-looking image could yield an incorrect suggestion.
- When the original and mirrored views disagree or no pair clears the score threshold for potato, the response includes a short field guide. It always compares the same two symptom patterns. The text does not report which disease the model favored. Checks that fail on image size, leaf detail or crop selection give a specific retake tip instead.
- Only written results for accepted matches go to the member's history. Images stay out of the database, static files and offline queue. The school configuration does not contact an external AI service. The service limits screening to 10 attempts per user and 100 total per 15 minutes.

## CropGuard comparison and rebuild

For a development check, six photos from each of the 19 supported classes in [PlantVillage](https://github.com/spMohanty/PlantVillage-Dataset/tree/master/raw/color) were passed through JPEG re-encoding at quality 80 and the classifier with the corresponding crop selected. With the full-precision model, 84 of 114 examples matched the label, 28 were inconclusive and 2 matched the wrong condition. The previous half-precision model returned 82 matches, 30 inconclusive results and 2 wrong conditions on those same examples. The two additional matches cleared the existing 0.85 threshold. The original data may overlap with training. These results do not establish field accuracy in Ethiopia. Evaluate independent local photos with agricultural advisers before relying on the tool. See [Mohanty, Hughes and Salathé (2016)](https://doi.org/10.3389/fpls.2016.01419).

The bundled `cropguard.tflite` is 16,218,128 bytes. Its SHA-256 is `cf18ec8efa728d76c7332fa7a1b726449456b96bdc09c499345c3f376f9c8557`. Phones send a compressed photo and receive text. The model stays on the server. The stock upstream TFLite file requires additional TensorFlow operations. The included conversion reads the original weights into standard layers, folds the extra rescaling into normalization and exports full-precision float32 weights with built-in operations. The server uses one CPU thread per interpreter and raw RGB values in the range 0–255.

To rebuild, use a separate empty directory and a fresh Python 3.12 environment. Copy `convert.py` there and run the commands below. The script verifies the input hash. CropGuard uses only the converted model at runtime. TensorFlow and the original weights stay outside the deployment.

```sh
python -m pip install tensorflow-cpu==2.21.0 keras==3.13.2 numpy==2.2.6
curl -fLO https://raw.githubusercontent.com/AshutoshGitMirror/plantdisease-cropguard/51f3d86cc89aae132c59093f5afdfc79084c6875/models/b0_final.keras
python convert.py
```
