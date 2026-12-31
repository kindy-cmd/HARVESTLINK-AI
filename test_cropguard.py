"""Exercise the bundled runtime and the abstention rules without remote images."""

import io
import unittest
from unittest.mock import patch

import numpy as np
from PIL import Image

import cropguard as cg


class LeafModel(unittest.TestCase):
    def test_full_precision_model(self):
        # The old float16 export also had float32 inputs and outputs.
        # Inspect the internal tensors, including the stored weights.
        tensors = cg._interpreter().get_tensor_details()
        self.assertEqual({t["dtype"] for t in tensors}, {np.float32, np.int32})

    def test_offline_runtime_shape_and_scores(self):
        scores = cg._predict(np.zeros((224, 224, 3), dtype=np.float32))
        self.assertEqual(len(scores), 2)
        for view in scores:
            self.assertEqual(view.shape, (38,))
            self.assertTrue(np.isfinite(view).all())
            self.assertAlmostEqual(float(view.sum()), 1, places=4)

    def test_labels_and_languages(self):
        for index, (crop, *names) in cg.LABELS.items():
            for lang, loc in cg.LANGUAGES.items():
                advice = cg.advice(index, lang)
                self.assertIn(cg.CROPS[crop][loc], advice)
                self.assertIn(cg.FOLLOW_UP[loc], advice)
                if names[0] is not None:
                    self.assertIn(names[loc], advice)

    @patch("cropguard._predict")
    def test_rejects_poor_input_and_unreliable_matches(self, predict):
        buf = io.BytesIO()
        im = Image.new("RGB", (240, 200), "green")
        im.save(buf, "JPEG")
        self.assertIsNone(cg.classify(buf.getvalue(), "maize"))
        predict.assert_not_called()
        im.paste("darkgreen", (0, 0, 120, 200))
        buf = io.BytesIO()
        im.save(buf, "JPEG")
        jpeg = buf.getvalue()
        for a, b, score, want in [
            (8, 8, 0.98, 8),
            (8, 9, 0.98, None),
            (8, 8, 0.51, None),
            (30, 30, 0.99, None),
            (1, 1, 0.99, None),
        ]:
            predict.return_value = (np.eye(38)[a] * score, np.eye(38)[b] * score)
            self.assertEqual(cg.classify(jpeg, "maize"), want)
