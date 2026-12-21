const dircetiveModule = import.meta.glob('./*.js', { eager: true });


export default function registerDirective(app) {
    for (const key in dircetiveModule) {
        const directive = dircetiveModule[key].default;
        const name = key.split("/").pop().replace(".js", '');
        app.directive(name, directive);
    }
}
