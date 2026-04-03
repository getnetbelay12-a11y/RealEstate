# Shega Edge WAF Setup

This folder contains baseline edge protection profiles:

- Cloudflare rules: [cloudflare-rules.md](/Users/getnetbelay/Documents/RealEstate/deploy/waf/cloudflare-rules.md)
- AWS WAF Web ACL template: [aws-waf-web-acl.json](/Users/getnetbelay/Documents/RealEstate/deploy/waf/aws-waf-web-acl.json)

## Apply AWS WAF template (example)

```bash
aws wafv2 create-web-acl --cli-input-json file://deploy/waf/aws-waf-web-acl.json --region us-east-1
```

After creation, associate with ALB/API Gateway.

## Rollout Advice

1. Start with managed/challenge mode.
2. Observe logs for 24-48 hours.
3. Tighten thresholds gradually.
