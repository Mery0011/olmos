import importlib.util
from pathlib import Path
import unittest
from urllib.parse import urlsplit, unquote

spec = importlib.util.spec_from_file_location('rotate_atlas', Path(__file__).with_name('rotate-atlas-password.py'))
rotation = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rotation)


class RotationTests(unittest.TestCase):
    def test_quoted_password_encoding_and_unrelated_settings(self):
        before = ('NODE_ENV="production"\nSECRET_TOKEN="keep-fixture"\n'
                  'MONGO_PROD="mongodb+srv://fixture:old@' + rotation.HOST + '/Olmos?retryWrites=true&w=majority"\n')
        after = rotation.replace_password(before, ['MONGO_PROD'], 'new @:/#?%"\\\n')
        self.assertIn('SECRET_TOKEN="keep-fixture"\n', after)
        uri = after.split('MONGO_PROD="', 1)[1].split('"', 1)[0]
        parsed = urlsplit(uri)
        self.assertEqual(unquote(parsed.password), 'new @:/#?%"\\\n')
        self.assertEqual(parsed.query, 'retryWrites=true&w=majority')
        self.assertEqual(parsed.path, '/Olmos')

    def test_local_updates_both_connections(self):
        uri = f'mongodb+srv://fixture:old@{rotation.HOST}/Olmos'
        before = f'MONGO_DEV={uri}\nMONGO_PROD={uri}\n'
        after = rotation.replace_password(before, ['MONGO_DEV', 'MONGO_PROD'], 'fresh')
        self.assertEqual(after.count('fixture:fresh@'), 2)

    def test_rejects_wrong_target_duplicates_missing_or_empty_secret(self):
        good = f'MONGO_PROD="mongodb+srv://fixture:old@{rotation.HOST}/Olmos"\n'
        for text in [good.replace('/Olmos', '/OtherProject'), good.replace(rotation.HOST, 'other.example'), good + good, 'NODE_ENV=production\n']:
            with self.assertRaises(ValueError):
                rotation.replace_password(text, ['MONGO_PROD'], 'fresh')
        with self.assertRaises(ValueError):
            rotation.replace_password(good, ['MONGO_PROD'], '')


if __name__ == '__main__':
    unittest.main()
