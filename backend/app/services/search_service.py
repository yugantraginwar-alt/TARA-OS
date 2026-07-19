from typing import List, dict
from loguru import logger

class BaseSearchProvider:
    def search(self, query: str, limit: int = 3) -> List[dict]:
        raise NotImplementedError

class GoogleSearchProvider(BaseSearchProvider):
    def search(self, query: str, limit: int = 3) -> List[dict]:
        logger.info(f"[Google Search] Query: '{query}'")
        return [
            {"title": f"Google Result for {query}", "url": "https://google.com/search?q=tara", "snippet": "Simulated Google search result snippet."}
        ]

class WikipediaSearchProvider(BaseSearchProvider):
    def search(self, query: str, limit: int = 3) -> List[dict]:
        logger.info(f"[Wikipedia Search] Query: '{query}'")
        return [
            {"title": "TARA AI Project Wiki", "url": "https://en.wikipedia.org/wiki/TARA", "snippet": "Wikipedia definition of autonomous agent platforms."}
        ]

class GitHubSearchProvider(BaseSearchProvider):
    def search(self, query: str, limit: int = 3) -> List[dict]:
        logger.info(f"[GitHub Crawler] Query: '{query}'")
        return [
            {"title": "googlemind/tara-assistant", "url": "https://github.com/googlemind/tara-assistant", "snippet": "Official open-source repository for TARA Assistant."}
        ]

class DuckDuckGoSearchProvider(BaseSearchProvider):
    def search(self, query: str, limit: int = 3) -> List[dict]:
        logger.info(f"[DuckDuckGo Search] Query: '{query}'")
        return [
            {"title": f"DuckDuckGo Query match: {query}", "url": "https://duckduckgo.com", "snippet": "Privacy-focused duck search results."}
        ]

class WebSearchLayer:
    """Consolidated provider lookup helper."""
    def __init__(self):
        self.providers = {
            "google": GoogleSearchProvider(),
            "wikipedia": WikipediaSearchProvider(),
            "github": GitHubSearchProvider(),
            "duckduckgo": DuckDuckGoSearchProvider()
        }

    def search_all(self, provider: str, query: str, limit: int = 3) -> List[dict]:
        prov = self.providers.get(provider.lower(), self.providers["duckduckgo"])
        return prov.search(query, limit)

web_search_layer = WebSearchLayer()
