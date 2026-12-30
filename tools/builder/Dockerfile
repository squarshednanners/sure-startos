FROM node:22-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends jq squashfs-tools squashfs-tools-ng
COPY --from=docker:29-cli /usr/local/bin/docker /usr/local/bin/docker
RUN curl -fsSL https://start9.com/start-cli/install.sh | sh
ENV PATH="/root/.local/bin:$PATH"
RUN start-cli --version
