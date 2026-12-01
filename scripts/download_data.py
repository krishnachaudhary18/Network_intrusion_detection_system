"""
Polaris NIDS — NSL-KDD Dataset Download Script
Downloads the NSL-KDD dataset files to data/raw/.
"""

import os
import sys
import urllib.request
from pathlib import Path


# NSL-KDD dataset URLs (University of New Brunswick mirror)
NSL_KDD_URLS = {
    "KDDTrain+.csv": "https://raw.githubusercontent.com/defcom17/NSL_KDD/master/KDDTrain%2B.csv",
    "KDDTest+.csv": "https://raw.githubusercontent.com/defcom17/NSL_KDD/master/KDDTest%2B.csv",
    "KDDTrain+_20Percent.csv": "https://raw.githubusercontent.com/defcom17/NSL_KDD/master/KDDTrain%2B_20Percent.csv",
    "KDDTest-21.csv": "https://raw.githubusercontent.com/defcom17/NSL_KDD/master/KDDTest-21.csv",
}

# Alternative mirror (backup)
NSL_KDD_URLS_ALT = {
    "KDDTrain+.csv": "https://raw.githubusercontent.com/jmnwong/NSL-KDD-Dataset/master/KDDTrain%2B.csv",
    "KDDTest+.csv": "https://raw.githubusercontent.com/jmnwong/NSL-KDD-Dataset/master/KDDTest%2B.csv",
}


def download_file(url: str, output_path: str, description: str = "") -> bool:
    """
    Download a file from URL with progress reporting.

    Parameters
    ----------
    url : str
        Download URL.
    output_path : str
        Local file path to save to.
    description : str
        Description for progress display.

    Returns
    -------
    bool
        True if download succeeded.
    """
    try:
        print(f"  📥 Downloading {description or os.path.basename(output_path)}...")
        print(f"     URL: {url}")

        def reporthook(block_num, block_size, total_size):
            downloaded = block_num * block_size
            if total_size > 0:
                pct = min(100, downloaded * 100 / total_size)
                mb_down = downloaded / (1024 * 1024)
                mb_total = total_size / (1024 * 1024)
                sys.stdout.write(f"\r     Progress: {pct:5.1f}% ({mb_down:.1f}/{mb_total:.1f} MB)")
            else:
                mb_down = downloaded / (1024 * 1024)
                sys.stdout.write(f"\r     Downloaded: {mb_down:.1f} MB")
            sys.stdout.flush()

        urllib.request.urlretrieve(url, output_path, reporthook)
        file_size = os.path.getsize(output_path)
        print(f"\n     ✅ Saved: {output_path} ({file_size / (1024*1024):.1f} MB)")
        return True

    except Exception as e:
        print(f"\n     ❌ Failed: {e}")
        return False


def download_nsl_kdd(output_dir: str = None, files: list = None) -> dict:
    """
    Download NSL-KDD dataset files.

    Parameters
    ----------
    output_dir : str, optional
        Directory to save files. Defaults to data/raw/.
    files : list, optional
        List of filenames to download. Defaults to train + test.

    Returns
    -------
    dict
        Mapping of filename → local path for successfully downloaded files.
    """
    if output_dir is None:
        base_dir = Path(__file__).resolve().parent.parent
        output_dir = base_dir / "data" / "raw"

    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    if files is None:
        files = ["KDDTrain+.csv", "KDDTest+.csv"]

    print("\n" + "=" * 60)
    print("📦 NSL-KDD Dataset Download")
    print("=" * 60)
    print(f"  Output directory: {output_dir}")
    print(f"  Files to download: {files}\n")

    downloaded = {}

    for filename in files:
        output_path = output_dir / filename

        # Skip if already exists
        if output_path.exists():
            file_size = output_path.stat().st_size
            print(f"  ⏭️  {filename} already exists ({file_size / (1024*1024):.1f} MB), skipping.")
            downloaded[filename] = str(output_path)
            continue

        # Try primary URL
        url = NSL_KDD_URLS.get(filename)
        if url and download_file(url, str(output_path), filename):
            downloaded[filename] = str(output_path)
            continue

        # Try alternative URL
        alt_url = NSL_KDD_URLS_ALT.get(filename)
        if alt_url:
            print(f"  🔄 Trying alternative mirror...")
            if download_file(alt_url, str(output_path), filename):
                downloaded[filename] = str(output_path)
                continue

        print(f"  ❌ Could not download {filename}")

    print(f"\n{'='*60}")
    print(f"✅ Downloaded {len(downloaded)}/{len(files)} files successfully.")
    if len(downloaded) < len(files):
        missing = set(files) - set(downloaded.keys())
        print(f"❌ Missing files: {missing}")
        print("\n💡 Manual download instructions:")
        print("   1. Visit: https://www.unb.ca/cic/datasets/nsl.html")
        print(f"   2. Download the NSL-KDD dataset")
        print(f"   3. Place the CSV files in: {output_dir}")
    print(f"{'='*60}\n")

    return downloaded


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Download NSL-KDD dataset")
    parser.add_argument(
        "--output-dir", "-o",
        type=str,
        default=None,
        help="Output directory (default: data/raw/)",
    )
    parser.add_argument(
        "--all", "-a",
        action="store_true",
        help="Download all available files (including 20%% train subset)",
    )
    args = parser.parse_args()

    files = None
    if args.all:
        files = list(NSL_KDD_URLS.keys())

    download_nsl_kdd(output_dir=args.output_dir, files=files)
