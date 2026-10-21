import importlib.util
import io
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('preview', Path(__file__).with_name('deploy.py'))
preview = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preview)


class PreviewDeploymentTests(unittest.TestCase):
    def test_rejects_untrusted_release_paths(self):
        for component, release in [('web', '../x'), ('api;id', 'a'*40+'-1'), ('web', 'a'*40+'-1/x')]:
            with self.assertRaises(ValueError):
                preview.validate(component, release)

    def test_rejects_archive_traversal(self):
        with tempfile.TemporaryDirectory() as temp:
            archive = Path(temp)/'bad.tar.gz'
            with tarfile.open(archive, 'w:gz') as tar:
                info = tarfile.TarInfo('../escape'); info.size=1
                tar.addfile(info, io.BytesIO(b'x'))
            with self.assertRaises(tarfile.FilterError):
                preview.extract(archive, Path(temp)/'release')
            self.assertFalse((Path(temp)/'escape').exists())

    def test_failed_health_restores_previous_release(self):
        import hashlib
        with tempfile.TemporaryDirectory() as temp:
            base=Path(temp); (base/'incoming').mkdir(); (base/'web/releases/old').mkdir(parents=True)
            old=base/'web/releases/old'; (base/'web/current').symlink_to(old)
            release='a'*40+'-1'; archive=base/'incoming'/f'web-{release}.tar.gz'
            with tarfile.open(archive,'w:gz') as tar:
                info=tarfile.TarInfo('server.js');info.size=1;tar.addfile(info,io.BytesIO(b'x'))
            archive.with_suffix('.gz.sha256').write_text(hashlib.sha256(archive.read_bytes()).hexdigest())
            with patch.object(preview,'BASE',base), patch.object(preview,'healthy',return_value=False), patch.object(preview,'control') as control:
                with self.assertRaises(RuntimeError):preview.deploy('web',release)
                self.assertEqual((base/'web/current').resolve(),old)
                self.assertEqual(control.call_count,2)


if __name__ == '__main__': unittest.main()
