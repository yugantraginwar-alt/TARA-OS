import urllib.parse
import webbrowser
from loguru import logger

class BrowserLayer:
    """
    Browser Automation Layer (Architectural Interfaces).
    Handles high-level Web interactions and search redirections.
    """

    def open_url(self, url: str) -> bool:
        """Open a specific URL in the system browser."""
        logger.info(f"[BROWSER ACTION] Navigating directly to: '{url}'")
        try:
            webbrowser.open(url)
            return True
        except Exception as e:
            logger.error(f"Failed to open URL '{url}': {e}")
            return False

    def search_google(self, query: str) -> bool:
        """Redirect user query to a Google search results page."""
        logger.info(f"[BROWSER ACTION] Google Search query: '{query}'")
        try:
            encoded_query = urllib.parse.quote_plus(query)
            url = f"https://www.google.com/search?q={encoded_query}"
            webbrowser.open(url)
            return True
        except Exception as e:
            logger.error(f"Failed Google search for '{query}': {e}")
            return False

    def search_youtube(self, query: str) -> bool:
        """Search Youtube for video streams matching search criteria."""
        logger.info(f"[BROWSER ACTION] YouTube Search query: '{query}'")
        try:
            encoded_query = urllib.parse.quote_plus(query)
            url = f"https://www.youtube.com/results?search_query={encoded_query}"
            webbrowser.open(url)
            return True
        except Exception as e:
            logger.error(f"Failed YouTube search for '{query}': {e}")
            return False

    def search_github(self, query: str) -> bool:
        """Search GitHub for repositories matching terms."""
        logger.info(f"[BROWSER ACTION] GitHub Search query: '{query}'")
        try:
            encoded_query = urllib.parse.quote_plus(query)
            url = f"https://github.com/search?q={encoded_query}"
            webbrowser.open(url)
            return True
        except Exception as e:
            logger.error(f"Failed GitHub search for '{query}': {e}")
            return False

browser_layer = BrowserLayer()
