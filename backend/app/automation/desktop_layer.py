import os
import subprocess
from loguru import logger

class DesktopLayer:
    """
    Desktop Automation Layer.
    Provides interfaces to interact with local applications, folders, files, and power states.
    For security and safety, destructive power actions are logged and simulated.
    """

    def open_application(self, app_name: str) -> bool:
        """Launch a desktop application by name or path."""
        logger.info(f"[DESKTOP ACTION] Opening application: '{app_name}'")
        try:
            # Use subprocess to avoid shell injection
            subprocess.run(["cmd", "/c", "start", "", app_name], shell=False, check=True)
            return True
        except Exception as e:
            logger.error(f"Failed to open application '{app_name}': {e}")
            return False

    def close_application(self, app_name: str) -> bool:
        """Close/terminate a running application by executable name (e.g. notepad.exe)."""
        logger.info(f"[DESKTOP ACTION] Closing application: '{app_name}'")
        try:
            # Check executable suffix
            executable = app_name if app_name.endswith('.exe') else f"{app_name}.exe"
            subprocess.run(["taskkill", "/f", "/im", executable], capture_output=True, check=True)
            return True
        except Exception as e:
            logger.warn(f"Taskkill failed or program not running for '{app_name}': {e}")
            return False

    def open_folder(self, folder_path: str) -> bool:
        """Open a local directory explorer folder."""
        logger.info(f"[DESKTOP ACTION] Opening folder: '{folder_path}'")
        try:
            if os.path.exists(folder_path):
                os.startfile(folder_path)
                return True
            else:
                logger.warn(f"Folder path does not exist: {folder_path}")
                return False
        except Exception as e:
            logger.error(f"Failed to open folder '{folder_path}': {e}")
            return False

    def open_file(self, file_path: str) -> bool:
        """Open a local document file using its system default association."""
        logger.info(f"[DESKTOP ACTION] Opening file: '{file_path}'")
        try:
            if os.path.exists(file_path):
                os.startfile(file_path)
                return True
            else:
                logger.warn(f"File path does not exist: {file_path}")
                return False
        except Exception as e:
            logger.error(f"Failed to open file '{file_path}': {e}")
            return False

    def launch_browser(self, url: str) -> bool:
        """Launch the default system browser and navigate to a URL."""
        logger.info(f"[DESKTOP ACTION] Launching browser to: '{url}'")
        try:
            import webbrowser
            webbrowser.open(url)
            return True
        except Exception as e:
            logger.error(f"Failed to launch browser: {e}")
            return False

    # ------------------------------------------------------------------
    # Safe Power State Simulations
    # ------------------------------------------------------------------

    def shutdown_pc(self) -> dict:
        """Simulate shutting down the computer (logged for user safety)."""
        msg = "SYSTEM SHUTDOWN TRIGGERED (Simulated for user safety)"
        logger.warning(f"[DESKTOP ACTION] {msg}")
        return {"action": "shutdown", "status": "simulated", "message": msg}

    def restart_pc(self) -> dict:
        """Simulate restarting the computer (logged for user safety)."""
        msg = "SYSTEM RESTART TRIGGERED (Simulated for user safety)"
        logger.warning(f"[DESKTOP ACTION] {msg}")
        return {"action": "restart", "status": "simulated", "message": msg}

    def sleep_pc(self) -> dict:
        """Simulate placing the computer in sleep/suspend mode."""
        msg = "SYSTEM SLEEP/SUSPEND TRIGGERED (Simulated for user safety)"
        logger.warning(f"[DESKTOP ACTION] {msg}")
        return {"action": "sleep", "status": "simulated", "message": msg}

desktop_layer = DesktopLayer()
