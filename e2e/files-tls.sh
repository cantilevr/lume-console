set -e

openssl req -x509 -newkey rsa:2048 -nodes -days 1 \
  -subj /CN=localhost -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" \
  -keyout /tls/rustfs_key.pem -out /tls/rustfs_cert.pem
rm -f /tls/truststore.p12
keytool -importcert -noprompt -alias files -file /tls/rustfs_cert.pem \
  -keystore /tls/truststore.p12 -storetype PKCS12 -storepass lume-e2e
chmod 644 /tls/*
