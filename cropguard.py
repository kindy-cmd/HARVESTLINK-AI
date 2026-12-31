"""Photo screening on the EthioFarm server. No outbound requests or file writes."""

import io
from functools import cache
from pathlib import Path
from threading import Lock

from PIL import Image

MODEL = Path(__file__).with_name("models") / "cropguard.tflite"
POTATO_MODEL = MODEL.with_name("husain-mobilenetv2.onnx")
POTATO_CENTROIDS = MODEL.with_name("husain-centroids.bin")
LOCK = Lock()
LANGUAGES = {"en": 0, "am": 1, "om": 2}
CROPS = {
    "maize": ("Maize", "በቆሎ", "Boqqolloo"),
    "potato": ("Potato", "ድንች", "Dinichaa"),
    "tomato": ("Tomato", "ቲማቲም", "Timaatima"),
    "pepper": ("Bell pepper", "ቃሪያ (ደወል)", "Qaaraa mi'aawaa"),
}

# Indices in the original 38-way output. Never remove other classes before
# taking the maximum. An unsupported crop must be able to win and abstain.
LABELS = {
    7: ("maize", "Gray leaf spot", "ግራጫ የቅጠል ነጠብጣብ", "Tuqaa daalacha baalaa"),
    8: ("maize", "Common rust", "የበቆሎ ዝገት", "Daagujjaa boqqolloo"),
    9: ("maize", "Northern leaf blight", "የበቆሎ ቅጠል ቃጠሎ", "Gubaa baala boqqolloo"),
    10: ("maize", None),
    18: ("pepper", "Bacterial spot", "የባክቴሪያ ነጠብጣብ", "Tuqaa baakteriyaa"),
    19: ("pepper", None),
    20: ("potato", "Early blight", "የመጀመሪያ ቃጠሎ", "Gubaa duraa"),
    21: ("potato", "Late blight", "የድንች ዋግ", "Gubaa boodaa"),
    22: ("potato", None),
    28: ("tomato", "Bacterial spot", "የባክቴሪያ ነጠብጣብ", "Tuqaa baakteriyaa"),
    29: ("tomato", "Early blight", "የመጀመሪያ ቃጠሎ", "Gubaa duraa"),
    30: ("tomato", "Late blight", "የቲማቲም ዋግ", "Gubaa boodaa"),
    31: ("tomato", "Leaf mold", "የቅጠል ሻጋታ", "Fayyaagii baalaa"),
    32: ("tomato", "Septoria leaf spot", "የሴፕቶሪያ ቅጠል ነጠብጣብ", "Tuqaa baalaa Septoria"),
    33: (
        "tomato",
        "Spider mite damage",
        "የሸረሪት መሰል ተባይ ጉዳት",
        "Miidhaa ilbiisa saaphaphuu",
    ),
    34: ("tomato", "Target spot", "ክብ የቅጠል ነጠብጣብ", "Tuqaa geengoo baalaa"),
    35: (
        "tomato",
        "Yellow leaf curl virus",
        "የቅጠል ቢጫነትና መጠቅለል ቫይረስ",
        "Vaayirasii baala keelloo maramu",
    ),
    36: ("tomato", "Mosaic virus", "የሞዛይክ ቫይረስ", "Vaayirasii moosaayikii"),
    37: ("tomato", None),
}

RETRY = (
    "No clear match. Check the crop and retake a sharp daylight photo of one leaf against a plain background. If symptoms persist, ask a local extension worker.",
    "ግልጽ ውጤት አልተገኘም። የሰብሉን ዓይነት ያረጋግጡ። አንድ ቅጠል በቀን ብርሃን በአንድ ቀለም ዳራ ላይ እንደገና ፎቶ ያንሱ። ምልክቶቹ ከቀጠሉ የግብርና ባለሙያ ያማክሩ።",
    "Bu'aan ifa miti. Midhaan filatte mirkaneessi. Baala tokko duubbee halluu tokko qabu irratti ifa guyyaatiin irra deebi'ii suuraa kaasi. Mallattoon yoo itti fufe ogeessa qonnaa gaafadhu.",
)
FOLLOW_UP = (
    "The model can be wrong. Confirm with a local extension worker before treating the crop.",
    "ውጤቱ ሊሳሳት ይችላል። እርምጃ ከመውሰድዎ በፊት የአካባቢዎን የግብርና ባለሙያ ያማክሩ።",
    "Bu'aan dogoggora qabaachuu danda'a. Tarkaanfii fudhachuu dura ogeessa qonnaa naannoo kee gaafadhu.",
)


def advice(index, lang):
    loc = LANGUAGES[lang]
    crop, *names = LABELS[index]
    title = CROPS[crop][loc] + " · "
    if names[0] is None:
        title += (
            "No clear signs in this photo",
            "በፎቶው ላይ ግልጽ ምልክት የለም",
            "Suuraa kana irratti mallattoon ifaan hin mul'atu",
        )[loc]
        step = (
            "A single leaf cannot rule out disease. Check nearby leaves and photograph any new symptoms.",
            "አንድ ቅጠል ብቻ ሰብሉ ጤናማ መሆኑን አያረጋግጥም። ሌሎች ቅጠሎችን ይመርምሩ።",
            "Baalli tokko qofti fayyaa midhaanii hin mirkaneessu. Baalota biroo ilaali.",
        )
    else:
        title += ("Possible match · ", "ሊሆን የሚችለው · ", "Ta'uu kan danda'u · ")[
            loc
        ] + names[loc]
        if index in (21, 30):
            step = (
                "Ask for advice today, especially if dark patches are spreading quickly. Avoid handling wet plants.",
                "በተለይ ጥቁር ነጠብጣቦች በፍጥነት ከተስፋፉ ዛሬውኑ ምክር ይጠይቁ። እርጥብ ተክሎችን አይንኩ።",
                "Keessumaa tuqaaleen gurraachi saffisaan yoo babal'atan har'a gorsa barbaadi. Biqiltuu jiidhaa hin tuqin.",
            )
        elif index in (33, 35, 36):
            step = (
                "Check leaf undersides for pests and compare new growth on nearby plants. Take photos to show your adviser.",
                "ከቅጠሉ ስር ተባይ ይፈልጉ። የአቅራቢያ ተክሎችን አዲስ ቅጠሎች ያወዳድሩ። ለባለሙያው ፎቶ ያሳዩ።",
                "Jala baalaa ilbiisa ilaali. Baala haaraa biqiltoota naannoo wal bira qabi. Suuraa ogeessatti agarsiisi.",
            )
        else:
            step = (
                "Check nearby leaves for spreading spots. Water at the soil surface and clean tools between plants.",
                "በአቅራቢያ ቅጠሎች ላይ ነጠብጣቦች እየተስፋፉ እንደሆነ ይመልከቱ። ውሃ በሥሩ ያጠጡ። መሣሪያዎችን ያጽዱ።",
                "Tuqaaleen baalota biroo irratti babal'achuu isaanii ilaali. Bishaan hundeetti obaasii meeshaalee qulqulleessi.",
            )
    return "\n\n".join((title, step[loc], FOLLOW_UP[loc]))


@cache
def _interpreter():
    # Each runtime loads only on its first use.
    from ai_edge_litert.interpreter import Interpreter

    net = Interpreter(model_path=str(MODEL), num_threads=1)
    net.allocate_tensors()
    return net


def _predict(pixels):
    with LOCK:
        net = _interpreter()
        inp = net.get_input_details()[0]["index"]
        out = net.get_output_details()[0]["index"]
        scores = []
        for view in (pixels, pixels[:, ::-1]):
            net.set_tensor(inp, view[None, ...].copy())
            net.invoke()
            scores.append(net.get_tensor(out)[0])
        return scores


@cache
def _potato_runtime():
    import numpy as np
    import onnxruntime as ort

    options = ort.SessionOptions()
    options.intra_op_num_threads = 1
    options.inter_op_num_threads = 1
    options.enable_cpu_mem_arena = False
    net = ort.InferenceSession(
        str(POTATO_MODEL), options, providers=["CPUExecutionProvider"]
    )
    # Reference leaf features supplied with Husain's model, in the same order.
    centers = np.fromfile(POTATO_CENTROIDS, dtype="<f4").reshape(66, 1280)
    return net, centers


def _predict_potato(image):
    import numpy as np

    # The export expects unscaled RGB, resized with Pillow bilinear filtering.
    x = np.asarray(image.resize((224, 224), Image.Resampling.BILINEAR), np.float32)
    with LOCK:
        try:
            net, centers = _potato_runtime()
            name = net.get_inputs()[0].name
            scores, features = net.run(None, {name: x[None]})
            # Apply the upstream leaf check before trusting a closed-set answer.
            norm = np.linalg.norm(features[0])
            similarity = np.einsum("ij,j->i", centers, features[0]).max()
            if not (norm > 0 and similarity >= 0.57 * norm):
                return None
            mirror = net.run(None, {name: x[None, :, ::-1].copy()})[0]
        except Exception as exc:
            # ONNX Runtime has multiple native exceptions with no common base.
            raise RuntimeError("Potato screening unavailable") from exc
    return scores[0], mirror[0]


def classify(jpeg, crop):
    """Return a supported label index or abstain. Scores are not clinical probabilities."""
    import numpy as np

    with Image.open(io.BytesIO(jpeg)) as image:
        if min(image.size) < 160:
            return None
        original = image.convert("RGB")
        rgb = np.asarray(original.resize((224, 224)), dtype=np.float32)
    # Reject flat, dark and non-leaf-like inputs before the closed-set model.
    r, g, b = rgb.transpose(2, 0, 1)
    foliage = (g > b + 10) & (g > r * 0.8) & (g > 35)
    if foliage.mean() < 0.10 or g.std() < 12:
        return None
    if crop == "potato":
        scores = _predict_potato(original)
        if scores is None:
            return None
        a, b = scores
    else:
        a, b = _predict(rgb)
    index = int(a.argmax())
    if index not in LABELS or LABELS[index][0] != crop:
        return None
    if b.argmax() != index or not (a[index] >= 0.85 and b[index] >= 0.85):
        return None
    return index
