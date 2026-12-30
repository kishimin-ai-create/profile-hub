const imageEndpointPath = "*/images";

const isHttpPost = ({ type, computed, object, property }) =>
  type === "MemberExpression" && !computed && object.name === "http" && property.name === "post";

const preferGeneratedImageMswHandler = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Prefer the generated MSW handler over a hand-written image endpoint handler",
    },
    schema: [],
    messages: {
      preferGeneratedHandler: "Use the generated MSW handler for the image endpoint instead.",
    },
  },
  create: (context) => ({
    CallExpression: (node) => {
      if (isHttpPost(node.callee) && node.arguments[0]?.value === imageEndpointPath) {
        context.report({ node, messageId: "preferGeneratedHandler" });
      }
    },
  }),
};

export default preferGeneratedImageMswHandler;
