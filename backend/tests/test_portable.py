import numpy as np

from ml.real_audio.esc10 import features, portable_spectrum


def test_cpu_mel_matches_training():
    rng = np.random.default_rng(42)
    for x in (rng.standard_normal(80000), np.sin(np.arange(80000) * .1), np.zeros(80000)):
        signal = x.astype(np.float32)
        np.testing.assert_allclose(portable_spectrum(signal), features(signal)[:128],
                                   rtol=0.0005, atol=0.0005)
