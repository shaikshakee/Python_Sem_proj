"""
Health Condition and Diagonists Platform Launcher
Usage:
    python run_app.py             # Start production full-stack server on http://localhost:8000 (auto-builds frontend)
    python run_app.py --no-build  # Start server without rebuilding frontend
    python run_app.py --test      # Run automated pytest test suite
    python run_app.py --seed      # Seed/re-seed database with realistic consultations
"""

import sys
import os
import argparse
import subprocess

# Ensure C extensions are bypassed on systems with application control restrictions
os.environ["DISABLE_SQLALCHEMY_CEXT"] = "1"

def build_frontend():
    """Build the React frontend using npm run build to ensure dist/ is fresh."""
    base_dir = os.path.dirname(os.path.abspath(__file__))
    frontend_dir = os.path.join(base_dir, "frontend")
    dist_dir = os.path.join(frontend_dir, "dist")
    
    if not os.path.exists(frontend_dir):
        print("⚠️ Frontend directory not found; skipping frontend build.")
        return

    print("\n🔨 Building frontend (Health Condition and Diagonists)...")
    try:
        # Use shell=True so Windows resolves npm properly
        res = subprocess.run(
            "npm run build",
            cwd=frontend_dir,
            shell=True,
            capture_output=True,
            text=True
        )
        if res.returncode == 0:
            print("✅ Frontend build completed successfully. Assets generated in frontend/dist.")
        else:
            print(f"⚠️ Frontend build warning/error (code {res.returncode}):")
            if res.stderr:
                print(res.stderr[:500])
            elif res.stdout:
                print(res.stdout[:500])
    except Exception as e:
        print(f"⚠️ Could not execute npm build: {e}")

def main():
    parser = argparse.ArgumentParser(description="Health Condition and Diagonists Platform Launcher")
    parser.add_argument("--host", default="127.0.0.1", help="Host interface to bind")
    parser.add_argument("--port", type=int, default=8000, help="Port to listen on (default 8000)")
    parser.add_argument("--reload", action="store_true", help="Enable hot reload for backend development")
    parser.add_argument("--no-build", action="store_true", help="Skip automatic frontend build on startup")
    parser.add_argument("--test", action="store_true", help="Run automated test suite")
    parser.add_argument("--seed", action="store_true", help="Seed/re-seed demo consultation database")

    args = parser.parse_args()

    if args.test:
        import pytest
        print("Running automated test suite...")
        sys.exit(pytest.main(["tests/test_api.py", "-v"]))

    if args.seed:
        from backend.app.seed_data import seed_consultations
        print("Seeding database with realistic consultation records...")
        seed_consultations(num_records=150)
        print("Database seeding completed.")
        return

    # Automatically build frontend unless --no-build is specified
    if not args.no_build:
        build_frontend()

    import uvicorn
    print("\n" + "=" * 70)
    print("  HEALTH CONDITION AND DIAGONISTS - CLINICAL INTELLIGENCE PLATFORM")
    print("=" * 70)
    print(f"  * Application URL:       http://localhost:{args.port}/")
    print(f"  * Interactive API Docs:  http://localhost:{args.port}/docs")
    print(f"  * Alternative ReDoc:     http://localhost:{args.port}/redoc")
    print(f"  * System Health Probe:   http://localhost:{args.port}/api/health")
    print("=" * 70)
    print("  💡 TIP: If you see old cached styling in your browser, press")
    print("          Ctrl + Shift + R (or Ctrl + F5) to force-refresh.")
    print("=" * 70 + "\n")

    uvicorn.run("backend.app.main:app", host=args.host, port=args.port, reload=args.reload)

if __name__ == "__main__":
    main()
