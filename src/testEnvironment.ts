/** Compilations TEST ChatGPT hermétiques, y compris si Vercel injecte les variables publiques de production. */
declare const __NV_TEST_CHATGPT__:boolean;
export const isolatedTestBuild=typeof __NV_TEST_CHATGPT__!=='undefined'&&__NV_TEST_CHATGPT__===true;
