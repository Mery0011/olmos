from pathlib import Path
import subprocess
import tempfile
import unittest


class PublicReadinessTests(unittest.TestCase):
    def check(self, responses):
        source = Path(__file__).with_name('activate-public.sh').read_text()
        function = source.split('wait_https() {', 1)[1].split('\n}\n', 1)[0]
        with tempfile.TemporaryDirectory() as temporary:
            sequence = Path(temporary) / 'responses'
            sequence.write_text('\n'.join(responses) + '\n')
            script = r'''
curl() {
    local response
    response=$(head -n 1 "$RESPONSES")
    if [[ $(wc -l < "$RESPONSES") -gt 1 ]]; then
        tail -n +2 "$RESPONSES" > "$RESPONSES.next"
        mv "$RESPONSES.next" "$RESPONSES"
    fi
    printf '%s' "$response"
}
sleep() { :; }
wait_https() { FUNCTION
}
wait_https olmos.kr
'''.replace('FUNCTION', function)
            import os
            return subprocess.run(['bash', '-c', script], env={**os.environ, 'RESPONSES': str(sequence)},
                                  text=True, capture_output=True)

    def test_reload_can_serve_maintenance_before_new_workers_are_ready(self):
        result = self.check(['503', '503', '200'])
        self.assertEqual(result.returncode, 0)
        self.assertIn('HTTPS status: 200', result.stdout)

    def test_persistent_failure_reports_status_and_does_not_pass(self):
        result = self.check(['502'])
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('HTTPS status: 502 (expected 200)', result.stderr)


if __name__ == '__main__':
    unittest.main()
