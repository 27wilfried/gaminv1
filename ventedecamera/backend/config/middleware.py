from django.utils.cache import add_never_cache_headers


class NoEdgeCacheMiddleware:
    """Stops the LWS Varnish edge cache from keeping API and admin responses:
    without Cache-Control it served them up to minutes old, so admin changes
    reached the site late. Static files (WhiteNoise, listed before this
    middleware) keep their own long-lived headers."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if not response.has_header("Cache-Control"):
            add_never_cache_headers(response)
        return response
