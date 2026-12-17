import os
import subprocess
import sys
from pathlib import Path

from django.test import SimpleTestCase

BACKEND = Path(__file__).resolve().parents[1]


def load_settings(**env):
    """Import settings in a fresh interpreter, since they are read once at startup."""
    clean = {k: v for k, v in os.environ.items() if not k.startswith('DJANGO_')}
    return subprocess.run(
        [sys.executable, '-c', 'import config.settings'],
        cwd=BACKEND,
        env={**clean, **env},
        capture_output=True,
        text=True,
    )


class DeploymentGuardTests(SimpleTestCase):
    def test_local_defaults_start(self):
        self.assertEqual(load_settings().returncode, 0)

    def test_debug_with_public_host_refuses_to_start(self):
        result = load_settings(DJANGO_ALLOWED_HOSTS='quoderat.org')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('DJANGO_DEBUG must be false', result.stderr)

    def test_production_without_secret_refuses_to_start(self):
        result = load_settings(DJANGO_DEBUG='false', DJANGO_ALLOWED_HOSTS='quoderat.org')
        self.assertIn('Set DJANGO_SECRET_KEY', result.stderr)

    def test_configured_production_starts(self):
        result = load_settings(DJANGO_DEBUG='false', DJANGO_ALLOWED_HOSTS='quoderat.org', DJANGO_SECRET_KEY='x' * 50)
        self.assertEqual(result.returncode, 0, result.stderr)
