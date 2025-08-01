import fetch from "node-fetch";
const core = require("@actions/core");

const SERVICEID = core.getInput("service-id") || process.env.SERVICEID;
const APIKEY = core.getInput("api-key") || process.env.APIKEY;
const DEPLOYMENT_TYPE = core.getInput("deployment-type") || process.env.DEPLOYMENT_TYPE || "deploy";
const IMAGE_URL = core.getInput("image-url") || process.env.IMAGE_URL;
const WAIT_FOR_SUCCESS =
  core.getInput("wait-for-success") || process.env.WAIT_FOR_SUCCESS;

async function retrieveStatus(deployId) {
  const response = await fetch(
    "https://api.render.com/v1/services/" + SERVICEID + "/deploys/" + deployId,
    {
      headers: { Authorization: `Bearer ${APIKEY}` },
    },
  );

  const data = await response.json();
  if (response.ok) {
    return data.status;
  } else {
    throw Error("Could not retrieve deploy information.")
  }
}

async function retrievePreviewStatus(previewId) {
  const response = await fetch(
    "https://api.render.com/v1/services/" + SERVICEID + "/previews/" + previewId,
    {
      headers: { Authorization: `Bearer ${APIKEY}` },
    },
  );

  const data = await response.json();
  if (response.ok) {
    return data.status;
  } else {
    throw Error("Could not retrieve preview information.")
  }
}

async function waitForSuccess(data, isPreview = false) {
  let previousStatus = "";
  while (true) {
    await new Promise((res) => {
      setTimeout(res, 10000);
    });

    const status = isPreview
      ? await retrievePreviewStatus(data.id)
      : await retrieveStatus(data.id);

    if (status !== previousStatus) {
      core.info(`${isPreview ? 'Preview' : 'Deploy'} status: ${status}`);
      previousStatus = status;
    }

    if (status.endsWith('failed') || status === 'canceled' || status === 'deactivated') {
      core.setFailed(`${isPreview ? 'Preview' : 'Deploy'} status: ${status}`);
      return;
    }

    if (status === "live") {
      core.info(`${isPreview ? 'Preview' : 'Deploy'} finished successfully`);
      return;
    }
  }
}

async function createPreview() {
  if (!IMAGE_URL) {
    core.setFailed("Image URL is required for preview deployments");
    return;
  }

  const response = await fetch(
    "https://api.render.com/v1/services/" + SERVICEID + "/preview",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${APIKEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        imagePath: IMAGE_URL
      })
    },
  );

  const data = await response.json();

  if (response.status === 401) {
    core.setFailed(
      "Render Deploy Action: Unauthorized. Please check your API key.",
    );
    return;
  } else if (!response.ok) {
    core.setFailed(
      `Preview creation error: ${data.message} (status code ${response.status})`,
    );
    return;
  }

  core.info(`Preview ${data.status} - Image: ${IMAGE_URL}`);

  if (WAIT_FOR_SUCCESS) {
    await waitForSuccess(data, true);
  }
}

async function createDeploy() {
  const response = await fetch(
    "https://api.render.com/v1/services/" + SERVICEID + "/deploys",
    {
      method: "POST",
      headers: { Authorization: `Bearer ${APIKEY}` },
    },
  );

  const data = await response.json();

  if (response.status === 401) {
    core.setFailed(
      "Render Deploy Action: Unauthorized. Please check your API key.",
    );
    return;
  } else if (!response.ok) {
    core.setFailed(
      `Deploy error: ${data.message} (status code ${response.status})`,
    );
    return;
  }

  core.info(`Deploy ${data.status} - Commit: ${data.commit.message}`);

  if (WAIT_FOR_SUCCESS) {
    await waitForSuccess(data, false);
  }
}

async function run() {
  if (DEPLOYMENT_TYPE === "preview") {
    await createPreview();
  } else {
    await createDeploy();
  }
}

run().catch((e) => core.setFailed(e.message));
