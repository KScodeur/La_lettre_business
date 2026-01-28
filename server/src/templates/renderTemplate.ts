import Handlebars from "handlebars";

export const renderTemplate = (html: string, variables: Record<string, unknown>) => {
  const template = Handlebars.compile(html, { noEscape: true });
  return template(variables);
};
