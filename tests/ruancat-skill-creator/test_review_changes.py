import unittest

from review_changes import CREATOR, review


class CreatorReviewTests(unittest.TestCase):
    def test_release_is_quiet(self):
        before = b'---\nname: demo\nmetadata:\n  version: "1.0.0"\n---\nText\n'
        after = before.replace(b"1.0.0", b"2.0.0").replace(b"\n", b"\r\n")
        self.assertFalse(review([(name, "SKILL.md", before, after) for name in (CREATOR, "demo")]))
        self.assertTrue(review([(CREATOR, "SKILL.md", before, after + b"new")]))

    def test_local_and_cross_skill_signals(self):
        one = ("a", "SKILL.md", None, None)
        self.assertFalse(review([one, ("a", "references/guide.md", None, None)]))
        self.assertIn("共同根因", review([one, ("b", "src/index.ts", None, None)]))
        self.assertIn("真实消费工具", review([("a", "templates/example.ts", None, None)]))
        self.assertIn("反例", review([("a", "evals/evals.json", None, None)]))
        self.assertIn("对照", review([one, (CREATOR, "scripts/check.py", None, None)]))

    def test_concurrent_signals_do_not_hide_review_obligations(self):
        rows = [
            (CREATOR, "SKILL.md", None, None),
            ("planner", "evals/triggers.json", None, None),
            ("runner", "templates/result.md", None, None),
        ]
        message = review(rows)
        self.assertEqual(message, review(reversed(rows)))
        for phrase in ("旧题保留", "共同根因", "必需协作", "交接结果", "未验项"):
            self.assertIn(phrase, message)
        self.assertEqual(message.count("回执"), 1)

    def test_unrelated_batch_is_not_a_creator_failure(self):
        message = review([(name, "SKILL.md", None, None) for name in ("export", "image")])
        self.assertIn("若无则保留局部修复", message)
        self.assertNotIn("已触及 Creator", message)
        self.assertNotIn("题集变化", message)
