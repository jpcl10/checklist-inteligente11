export const POLICIES = {
  signatures: {
    minForSampling: 3,
    validate(count: number, signed: number) {
      if (count === 0) return true;
      if (count < this.minForSampling) {
        return signed === count;
      }
      return signed >= this.minForSampling;
    },
    message(count: number, signed: number) {
      if (count === 0) return '';
      if (count < this.minForSampling) {
        return `Você selecionou ${count} trabalhador(es). Assinados: ${signed}. Todos precisam assinar.`;
      }
      return `Você selecionou ${count} trabalhadores. Assinados: ${signed}. Pelo menos ${this.minForSampling} precisam assinar para validar por amostragem.`;
    },
  },
};

let DYNAMIC_POLICIES: typeof POLICIES | null = null;

export const getPolicies = (): typeof POLICIES => {
  return DYNAMIC_POLICIES || POLICIES;
};

export const initPolicies = async (token: string | null, tenantId: string | null) => {
  try {
    if (!token || !tenantId) {
      DYNAMIC_POLICIES = null;
      return;
    }
    const res = await fetch('/api/policies', {
      method: 'GET',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(tenantId ? { 'X-Tenant-Id': tenantId } : {}),
      },
    });
    if (!res.ok) {
      DYNAMIC_POLICIES = null;
      return;
    }
    const json = await res.json();
    DYNAMIC_POLICIES = {
      signatures: {
        minForSampling: Number(json?.signatures?.minForSampling ?? POLICIES.signatures.minForSampling),
        validate: POLICIES.signatures.validate,
        message: POLICIES.signatures.message,
      },
    };
  } catch {
    DYNAMIC_POLICIES = null;
  }
};
