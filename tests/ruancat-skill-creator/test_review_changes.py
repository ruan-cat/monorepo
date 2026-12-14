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
