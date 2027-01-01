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

RETRY = {
    "small": (
        "This photo is too small to check. Use the original photo or move closer and take a new one.",
        "ፎቶው ለምርመራ በጣም ትንሽ ነው። ዋናውን ፎቶ ይጠቀሙ ወይም ቀረብ ብለው እንደገና ያንሱ።",
        "Suuraan kun baay’ee xiqqaadha. Suuraa jalqabaa fayyadami yookaan itti dhiyaadhuu suuraa haaraa kaasi.",
    ),
    "leaf": (
        "The model could not see enough leaf detail. Fill the frame with one leaf in daylight. Tap the damaged area to focus.",
        "ሞዴሉ በቂ የቅጠል ዝርዝር ማየት አልቻለም። አንድ ቅጠል በቀን ብርሃን ማያውን እንዲሞላ ያንሱ። የተጎዳውን ክፍል በማያው ላይ ይንኩ።",
        "Ibsi baalaa gahaan hin mul’anne. Ifa guyyaatiin baalli tokko akka iskiriinii guutu godhi. Bakka miidhame irratti tuqi.",
    ),
    "crop": (
        "The model could not confirm the selected crop. Check the crop name and photograph one whole leaf against a plain background.",
        "ሞዴሉ የተመረጠውን ሰብል ማረጋገጥ አልቻለም። የሰብሉን ስም ያረጋግጡ። አንድ ሙሉ ቅጠል በአንድ ቀለም ዳራ ላይ ያንሱ።",
        "Moodeelichi midhaan filatte mirkaneessuu hin dandeenye. Maqaa midhaanii mirkaneessi. Baala guutuu tokko duubbee halluu tokko qabu irratti kaasi.",
    ),
    "disagree": (
        "Two views of this photo gave different results. Disease is still possible. Try another affected leaf.",
        "ፎቶውን ከሁለት አቅጣጫ ሲመረምር ሞዴሉ የተለያዩ ውጤቶችን ሰጠ። በሽታ ሊኖር ይችላል። ሌላ የተጎዳ ቅጠል ይሞክሩ።",
        "Suuraa kana kallattii lama irraa ilaaluun bu’aa adda addaa kenne. Dhukkubni jiraachuu danda’a. Baala miidhame kan biraa yaali.",
    ),
    "uncertain": (
        "The model found no confident match. Disease is still possible. Focus on the edges of the spots on another leaf.",
        "ሞዴሉ ግልጽ ውጤት አላገኘም። በሽታ ሊኖር ይችላል። በሌላ ቅጠል ላይ የነጠብጣቦቹ ጠርዞች በግልጽ እንዲታዩ ፎቶ ያንሱ።",
        "Moodeelichi bu’aa amansiisaa hin arganne. Dhukkubni jiraachuu danda’a. Baala biraa irratti qarri tuqaalee ifatti akka mul’atu suuraa kaasi.",
    ),
}

# The same comparison goes to every inconclusive potato scan, regardless of
# which labels the model favored. Older clients display the plain text intact.
POTATO_GUIDE = (
    (
        "Potato field guide",
        "የድንች የመስክ መመሪያ",
        "Qajeelfama dirree dinichaa",
    ),
    (
        "Brown spots with rings and yellow edges can occur with early blight. Check older, lower leaves for similar spots.",
        "በውስጣቸው ቀለበቶች ያሏቸውና ዙሪያቸው ቢጫ የሆነ ቡናማ ነጠብጣቦች የመጀመሪያ ቃጠሎ ምልክት ሊሆኑ ይችላሉ። የታችኛዎቹን የቆዩ ቅጠሎች ይመርምሩ።",
        "Tuqaaleen bunni geengoo keessaa fi qarqara keelloo qaban mallattoo gubaa duraa ta’uu danda’u. Baalota moofaa jala jiran ilaali.",
    ),
    (
        "Dark, wet-looking patches that spread quickly can occur with late blight. If you see these, contact a local extension worker today.",
        "እርጥብ የሚመስሉና በፍጥነት የሚስፋፉ ጠቆር ያሉ ነጠብጣቦች የድንች ዋግ ምልክት ሊሆኑ ይችላሉ። ካዩዋቸው ዛሬውኑ የአካባቢዎን የግብርና ባለሙያ ያነጋግሩ።",
        "Tuqaaleen gurraachoo jiidhaa fakkaatan kan saffisaan babal’atan mallattoo gubaa boodaa ta’uu danda’u. Yoo argite har’uma ogeessa qonnaa naannoo keetii qunnami.",
    ),
)


def retry_advice(crop, reason, lang):
    loc = LANGUAGES[lang]
    parts = [RETRY[reason][loc]]
    if crop == "potato" and reason in ("uncertain", "disagree"):
        parts.extend(line[loc] for line in POTATO_GUIDE)
    return "\n\n".join(parts)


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


def screen(jpeg, crop):
    """Return (label, None) for a match or (None, retry reason) otherwise."""
    import numpy as np

    with Image.open(io.BytesIO(jpeg)) as image:
        if min(image.size) < 160:
            return None, "small"
        original = image.convert("RGB")
        rgb = np.asarray(original.resize((224, 224)), dtype=np.float32)
    # Reject flat, dark and non-leaf-like inputs before the closed-set model.
    r, g, b = rgb.transpose(2, 0, 1)
    foliage = (g > b + 10) & (g > r * 0.8) & (g > 35)
    if foliage.mean() < 0.10 or g.std() < 12:
        return None, "leaf"
    if crop == "potato":
        scores = _predict_potato(original)
        if scores is None:
            return None, "leaf"
        a, b = scores
    else:
        a, b = _predict(rgb)
    index = int(a.argmax())
    if index not in LABELS or LABELS[index][0] != crop:
        return None, "crop"
    if b.argmax() != index:
        return None, "disagree"
    if a[index] >= 0.85 and b[index] >= 0.85:
        return index, None

    # Retry only a consistent potato disease candidate. Never turn an
    # uncertain scan into a healthy result or switch to a different label.
    if index in (20, 21) and a[index] >= 0.5 and b[index] >= 0.5:
        rotated = _predict_potato(original.transpose(Image.Transpose.ROTATE_90))
        if rotated is not None and all(
            view.argmax() == index and view[index] >= 0.85 for view in rotated
        ):
            return index, None
    return None, "uncertain"


def classify(jpeg, crop):
    """Index-only interface for offline comparisons."""
    return screen(jpeg, crop)[0]
