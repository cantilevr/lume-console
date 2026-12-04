set -e

aws s3api create-bucket --bucket lume-files
aws s3api put-bucket-cors --bucket lume-files --cors-configuration '{
  "CORSRules": [{
    "AllowedOrigins": ["https://localhost:4173"],
    "AllowedMethods": ["PUT", "GET"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3000
  }]
}'
aws s3api put-bucket-policy --bucket lume-files --policy '{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": "*",
    "Action": ["s3:GetObject"],
    "Resource": ["arn:aws:s3:::lume-files/*"]
  }]
}'
