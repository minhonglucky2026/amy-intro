/* WorkBuddy 云服务公开配置
 * 来源：workbuddy_cloud_service 激活后返回的 publicConfig。
 * publishableKey 本身不含权限，服务端按来源域名校验；endpoint 为当前应用的数据面地址。
 * 应用重新发布时复用同一 applicationId，域名保持不变，配置无需修改。 */
window.WORKBUDDY_CLOUD_CONFIG = {
  endpoint: "https://wbapp-tgwrhkgohst5nksxa8h8br.app.workbuddy.host",
  oauthRelayBaseUrl: "https://www.workbuddy.cn/v2/as/genie-baas/oauth",
  publishableKey: "wbpk_TgwRHKgohsT5NksXa8h8Br_3w2d3DTG5I1a1ukowL4FgfEPiKuIimYo"
};
