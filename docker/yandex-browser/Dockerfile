ARG BASE_IMAGE
FROM ${BASE_IMAGE}
USER root
RUN chmod 0711 /root && useradd --uid 10001 --create-home browser \
    && mkdir -p /home/browser/state && chown browser:browser /home/browser/state
ENV HOME=/home/browser PYTHONPATH=/runner PYTHONDONTWRITEBYTECODE=1
USER 10001:10001
WORKDIR /runner
ENTRYPOINT []
CMD ["gunicorn", "--bind", "0.0.0.0:8096", "--workers", "1", "--threads", "6", "--timeout", "60", "--access-logfile", "/dev/null", "--no-control-socket", "browser_engine.admin_server:app"]
