import React from "react";
import { Body, Button, Container, Head, Html, Preview, Text } from "@react-email/components";
import type { ReactElement } from "react";

export const EMAIL_TEMPLATES = [
  "org-invite",
  "password-reset",
  "magic-link",
  "email-otp",
  "verify-email",
  "welcome",
  "receipt",
  "support-session",
] as const;

export type EmailTemplate = (typeof EMAIL_TEMPLATES)[number];

export type TemplateVars = {
  appName: string;
  url?: string;
  code?: string;
  orgName?: string;
  inviterName?: string;
};

const button = {
  background: "#111",
  color: "#fff",
  padding: "12px 18px",
  borderRadius: "8px",
  textDecoration: "none",
  fontWeight: 700,
} as const;

function Layout(props: { preview: string; children: ReactElement | ReactElement[] }) {
  return (
    <Html lang="pt-BR">
      <Head />
      <Preview>{props.preview}</Preview>
      <Body style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif", color: "#152133" }}>
        <Container style={{ maxWidth: 560, margin: "0 auto", padding: "24px 0" }}>{props.children}</Container>
      </Body>
    </Html>
  );
}

export function renderTemplate(
  template: EmailTemplate,
  vars: TemplateVars,
): { subject: string; element: ReactElement } {
  const app = vars.appName;
  const url = vars.url ?? "";

  switch (template) {
    case "verify-email":
      return {
        subject: `Confirme seu e-mail no ${app}`,
        element: (
          <Layout preview={`Confirme seu e-mail no ${app}`}>
            <Text>Confirme seu e-mail para acessar {app}.</Text>
            <Button href={url} style={button}>
              Confirmar e-mail
            </Button>
          </Layout>
        ),
      };
    case "password-reset":
      return {
        subject: `Redefinir senha — ${app}`,
        element: (
          <Layout preview="Redefina sua senha">
            <Text>Recebemos um pedido para redefinir sua senha no {app}. O link expira em 30 minutos.</Text>
            <Button href={url} style={button}>
              Redefinir senha
            </Button>
          </Layout>
        ),
      };
    case "magic-link":
      return {
        subject: `Seu link de acesso — ${app}`,
        element: (
          <Layout preview="Entre sem senha">
            <Text>Use o botão abaixo para entrar no {app}. Se você não pediu este e-mail, ignore.</Text>
            <Button href={url} style={button}>
              Entrar
            </Button>
          </Layout>
        ),
      };
    case "email-otp":
      return {
        subject: `Seu código de acesso — ${app}`,
        element: (
          <Layout preview={`Código ${vars.code ?? ""}`}>
            <Text>Use este código para entrar no {app}. Ele expira em 5 minutos.</Text>
            <Text style={{ fontSize: 28, fontWeight: 700, letterSpacing: "0.3em" }}>{vars.code ?? ""}</Text>
            <Text>Se você não pediu este e-mail, ignore.</Text>
          </Layout>
        ),
      };
    case "welcome":
      return {
        subject: `Bem-vindo ao ${app}`,
        element: (
          <Layout preview={`Sua conta no ${app} está pronta`}>
            <Text>Sua conta no {app} foi criada. O próximo passo é abrir o app e criar ou escolher uma organização.</Text>
            {url ? (
              <Button href={url} style={button}>
                Abrir o app
              </Button>
            ) : (
              <Text>Abra o app quando quiser continuar.</Text>
            )}
          </Layout>
        ),
      };
    case "org-invite":
      return {
        subject: `Convite para ${vars.orgName ?? "uma organização"} no ${app}`,
        element: (
          <Layout preview={`Convite para ${vars.orgName ?? "organização"}`}>
            <Text>
              {vars.inviterName ?? "Alguém"} convidou você para {vars.orgName ?? "uma organização"} no {app}.
            </Text>
            <Button href={url} style={button}>
              Aceitar convite
            </Button>
          </Layout>
        ),
      };
    case "receipt":
      return {
        subject: `Recibo — ${app}`,
        element: (
          <Layout preview="Recibo de pagamento">
            <Text>Seu pagamento no {app} foi confirmado.</Text>
            {url ? (
              <Button href={url} style={button}>
                Ver detalhes
              </Button>
            ) : (
              <Text>Guarde este e-mail para sua referência.</Text>
            )}
          </Layout>
        ),
      };
    case "support-session":
      return {
        subject: `Acompanhamento iniciado — ${app}`,
        element: (
          <Layout preview="Um administrador da plataforma iniciou um acompanhamento">
            <Text>
              Um super-admin iniciou um acompanhamento somente leitura na organização {vars.orgName ?? "selecionada"}.
            </Text>
          </Layout>
        ),
      };
  }
}

export function isEmailTemplate(value: string): value is EmailTemplate {
  return (EMAIL_TEMPLATES as readonly string[]).includes(value);
}
