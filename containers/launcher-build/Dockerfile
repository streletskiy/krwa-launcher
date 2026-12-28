# Keep the packaging toolchain, but use the same Node LTS as CI and Windows.
FROM node:26.15.1-bookworm-slim@sha256:91800df00693b328158b9ed5ed77eb28d63afdba500fed37789eed57dc17e214 AS node
FROM electronuserland/builder:22@sha256:072b68407c841b888704827702ebd52ed82e6923b5c1d0657ffdef43fd5b0dad
COPY --from=node /usr/local/ /opt/node/
ENV PATH="/opt/node/bin:$PATH"
RUN node --version | grep -Fx v26.15.1 && npm --version
