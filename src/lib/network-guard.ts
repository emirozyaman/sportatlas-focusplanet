// Tarayıcıda çalışan form işlemlerini (Server Action) ağ kopmasına karşı korur.
// Sunucuya ulaşılamazsa (internet kesildi, sunucu kapandı) hata sayfası açmak yerine,
// formun içinde anlaşılır bir Türkçe mesaj gösterir ve öğrencinin yazdıklarını korur.
// Bu dosya sunucu kodu içermez; sadece tarayıcıdaki formlar kullanır.

export const OFFLINE_MESSAGE = "İnternet bağlantın yok gibi görünüyor. Bağlandığında tekrar dene.";
export const NETWORK_ERROR_MESSAGE = "İşlem tamamlanamadı. İnternet bağlantını kontrol edip tekrar dene.";

// Next.js, yönlendirme (redirect) ve "bulunamadı" gibi işleri de özel hata olarak fırlatır.
// Bunlar gerçek hata değildir; yutmadan olduğu gibi geçirilmelidir.
function isNextControlFlow(error: unknown): boolean {
  const digest = (error as { digest?: unknown } | null)?.digest;
  return typeof digest === "string" && digest.startsWith("NEXT_");
}

export function withNetworkGuard<State, Payload>(
  action: (prev: State, payload: Payload) => Promise<State>,
  // Hata olunca formun göstereceği durum. payload: öğrencinin gönderdiği alanlar (yazdıklarını korumak için).
  onError: (message: string, payload: Payload, prev: State) => State,
) {
  return async (prev: State, payload: Payload): Promise<State> => {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return onError(OFFLINE_MESSAGE, payload, prev);
    }
    try {
      return await action(prev, payload);
    } catch (error) {
      if (isNextControlFlow(error)) throw error;
      return onError(NETWORK_ERROR_MESSAGE, payload, prev);
    }
  };
}

// Giriş/kayıt formlarında yazılanları (şifre hariç) geri vermek için
export function textField(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}
