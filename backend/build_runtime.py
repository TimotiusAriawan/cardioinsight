"""Trim scientific libraries' test suites in Vercel's generated environment.

Runtime modules, native binaries, licences, and the frozen model are preserved.
This hook must never prune the original workspace or a developer environment.
"""
import json
import os
from pathlib import Path
import shutil
import sys
import sysconfig


def main():
    project = Path(__file__).resolve().parent
    prefix = Path(sys.prefix).resolve()
    site_packages = Path(sysconfig.get_path("purelib")).resolve()
    generated = project / ".vercel"
    if not os.environ.get("VERCEL") or not prefix.is_relative_to(generated):
        raise RuntimeError("Refusing to prune anything outside Vercel's generated project environment")
    if not site_packages.is_relative_to(prefix):
        raise RuntimeError("Unexpected dependency location")

    targets = []
    for package in ("numpy", "pandas", "scipy", "sklearn"):
        package_root = site_packages / package
        if not package_root.is_dir() or package_root.is_symlink():
            continue
        for current, directories, _ in os.walk(package_root, followlinks=False):
            if "tests" in directories:
                candidate = Path(current) / "tests"
                if candidate.is_symlink() or not candidate.resolve().is_relative_to(site_packages):
                    raise RuntimeError("Unexpected test-directory target")
                targets.append(candidate)
                directories.remove("tests")

    removed_bytes = 0
    for target in targets:
        removed_bytes += sum(path.stat().st_size for path in target.rglob("*") if path.is_file() and not path.is_symlink())
        shutil.rmtree(target)
    print(json.dumps({"dependency_test_directories_removed": len(targets), "bytes_removed": removed_bytes}))

    # Exercise the actual frozen Linux artifact after trimming, on invented input.
    from main import get_model
    from ml_v2.inference import predict_patient
    demo = {"age": 18262.5, "gender": 1, "height": 170, "weight": 75,
            "ap_hi": 130, "ap_lo": 85, "cholesterol": 1, "gluc": 1,
            "smoke": 0, "alco": 0, "active": 1}
    result = predict_patient(demo, model=get_model())
    if abs(result["cvd_probability"] - 0.4983559660961463) > 1e-12 or result["cvd_present"] != 0:
        raise RuntimeError("Frozen-model synthetic parity failed after dependency trimming")
    print("Actual frozen CatBoost Linux inference parity passed after dependency trimming")


if __name__ == "__main__":
    main()
