set -e

[ -f /tls/truststore.p12 ] && exit 0
openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
  -subj /CN=localhost -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" \
  -keyout /tls/rustfs_key.pem -out /tls/rustfs_cert.pem
cp "$JAVA_HOME/lib/security/cacerts" /tls/truststore.new
keytool -importcert -noprompt -alias files -file /tls/rustfs_cert.pem \
  -keystore /tls/truststore.new -storepass changeit
chmod 644 /tls/*
mv /tls/truststore.new /tls/truststore.p12
