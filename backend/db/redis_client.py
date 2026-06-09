import redis

from backend.core.config import UPSTASH_REDIS_URL

# Initialize the Redis client using the connection URL from the environment
redis_client = redis.from_url(UPSTASH_REDIS_URL, ssl_cert_reqs="none")

def get_redis_client():
    return redis_client
