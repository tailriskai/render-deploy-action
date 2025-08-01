# Render Deploy action

This action triggers a Render deploy or creates a preview deployment.

## Inputs

## `service-id`

**Required** The serviceID of the Render service to trigger the deploy on. When viewing a service in the Render dashboard grab this value from the URL - it will start with `srv-`

## `api-key`

**Required** Render API key

## `deployment-type`

**Optional** Type of deployment - `deploy` for regular deployment or `preview` for preview deployment. Defaults to `deploy`.

## `image-url`

**Required for preview deployments** Image URL for preview deployment (required when `deployment-type` is `preview`)

## `wait-for-success`

**Optional** When true job will pend until the deployment gets to the status `live`

## Example usage

Use GitHub Action secrets to set the values of `service-id` and `api-key` and then add to your workflow with:

### Regular Deployment

```
name: My Deploy

on:
  push:
    branches: [ master ]
  pull_request:
    branches: [ master ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to production
        uses: johnbeynon/render-deploy-action@v0.0.8
        with:
          service-id: ${{ secrets.MY_RENDER_SERVICE_ID }}
          api-key: ${{ secrets.MY_RENDER_API_KEY }}
          deployment-type: deploy
          wait-for-success: true
```

### Preview Deployment

```
name: Preview Deploy

on:
  pull_request:
    branches: [ master ]

jobs:
  preview:
    runs-on: ubuntu-latest
    steps:
      - name: Create preview deployment
        uses: johnbeynon/render-deploy-action@v0.0.8
        with:
          service-id: ${{ secrets.MY_RENDER_SERVICE_ID }}
          api-key: ${{ secrets.MY_RENDER_API_KEY }}
          deployment-type: preview
          image-url: ${{ secrets.MY_DOCKER_IMAGE_URL }}
          wait-for-success: true
```

## Notes

- Preview deployments are only available for image-backed services
- The preview deployment will use the settings of the base service, except for any overrides provided
- You can view all active previews from your service's Previews tab in the Render Dashboard
